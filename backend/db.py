"""SQLite helpers for users + orders.

Single file DB, single connection per process (Flask is single-process for MVP).
Switch to a connection pool if we ever go multi-worker.
"""
import os
import sqlite3
import threading
import time
import logging
from pathlib import Path

logger = logging.getLogger("clipscriber.db")

DB_PATH = Path(os.getenv("CLIPSCRIBER_DB", str(Path(__file__).parent.parent / "data" / "clipscriber.db")))
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

_LOCK = threading.Lock()
_CONN = None


def conn():
    """Return a process-wide SQLite connection, initializing the schema on first call."""
    global _CONN
    if _CONN is None:
        with _LOCK:
            if _CONN is None:
                _CONN = sqlite3.connect(str(DB_PATH), check_same_thread=False, isolation_level=None)
                _CONN.execute("PRAGMA journal_mode=WAL")
                _CONN.execute("PRAGMA foreign_keys=ON")
                _init_schema(_CONN)
    return _CONN


def _init_schema(c):
    c.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        google_id     TEXT PRIMARY KEY,
        email         TEXT NOT NULL,
        name          TEXT,
        picture       TEXT,
        tier          TEXT NOT NULL DEFAULT 'free',  -- free / pro / team
        created_at    TEXT NOT NULL DEFAULT (datetime('now')),
        upgraded_at   TEXT
    );

    CREATE TABLE IF NOT EXISTS orders (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        user_google_id  TEXT NOT NULL,
        paypal_order_id TEXT UNIQUE,                 -- nullable since Creem support added
        creem_checkout_id TEXT,                      -- nullable; unique via idx_orders_creem_id
        plan_id         TEXT NOT NULL,               -- pro / team
        amount          TEXT NOT NULL,               -- "8.00" / "20.00"
        currency        TEXT NOT NULL DEFAULT 'USD',
        status          TEXT NOT NULL DEFAULT 'pending',  -- pending / completed / failed
        provider        TEXT NOT NULL DEFAULT 'paypal',   -- paypal / creem
        created_at      TEXT NOT NULL DEFAULT (datetime('now')),
        captured_at     TEXT,
        FOREIGN KEY (user_google_id) REFERENCES users(google_id)
    );

    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_google_id);
    """)
    # Idempotent migrations for existing DBs created before Creem support.
    # SQLite can't ADD CONSTRAINT, so columns must already be nullable in
    # the new schema.  ALTER TABLE ADD COLUMN fills in defaults for old rows.
    cols = {row[1] for row in c.execute("PRAGMA table_info(orders)").fetchall()}
    if "provider" not in cols:
        c.execute("ALTER TABLE orders ADD COLUMN provider TEXT NOT NULL DEFAULT 'paypal'")
    if "creem_checkout_id" not in cols:
        c.execute("ALTER TABLE orders ADD COLUMN creem_checkout_id TEXT")
    # Unique index for Creem lookups.  Multiple NULLs are fine in SQLite,
    # so old PayPal rows (which have NULL here) won't collide.
    c.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_creem_id ON orders(creem_checkout_id)")

    # Migrate orders table: add ls_checkout_id column (LS = third provider).
    # Same nullable pattern as creem_checkout_id.
    if "ls_checkout_id" not in cols:
        c.execute("ALTER TABLE orders ADD COLUMN ls_checkout_id TEXT")
    c.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_ls_id ON orders(ls_checkout_id)")

    # Migrate orders table: add refund tracking (P0 refund handler, 2026-06-11).
    # Both columns nullable; filled only when a PayPal refund webhook lands.
    if "refunded_at" not in cols:
        c.execute("ALTER TABLE orders ADD COLUMN refunded_at TEXT")
    if "refund_id" not in cols:
        c.execute("ALTER TABLE orders ADD COLUMN refund_id TEXT")

    # Transcription history table — persisted across restarts.
    # Previously jobs were in-memory (lost on restart). This lets logged-in
    # users see their past transcriptions.
    c.execute("""
    CREATE TABLE IF NOT EXISTS transcriptions (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        user_google_id  TEXT,                          -- NULL for anonymous (IP-only) jobs
        source_url      TEXT,                          -- original video/audio URL (NULL for uploads)
        source_filename TEXT,                          -- uploaded file name (NULL for URL jobs)
        title           TEXT,                          -- video/page title if available
        text            TEXT NOT NULL,                 -- full transcription text
        segments_json   TEXT,                          -- JSON array of {start, end, text} segments
        language        TEXT,                          -- detected language code (e.g. "en", "zh")
        duration_s      REAL,                          -- audio duration in seconds
        status          TEXT NOT NULL DEFAULT 'done',  -- done / error
        error_message   TEXT,                          -- error details if status=error
        created_at      TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_google_id) REFERENCES users(google_id)
    );
    """)
    c.execute("CREATE INDEX IF NOT EXISTS idx_trans_user ON transcriptions(user_google_id)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_trans_created ON transcriptions(created_at DESC)")

    # AI feature usage tracking — per user/IP, per feature, per calendar month.
    # Used to enforce Free-tier quotas (e.g. 5 chapters/month, 1 mindmap/month).
    c.execute("""
    CREATE TABLE IF NOT EXISTS ai_usage (
        user_key   TEXT NOT NULL,          -- google_id (logged in) or IP (anonymous)
        feature    TEXT NOT NULL,          -- 'chapters' / 'mindmap' / 'qa'
        month      TEXT NOT NULL,          -- 'YYYY-MM'
        count      INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_key, feature, month)
    );
    """)

    # Migrate users table: add last_payment_at (A4 decision).
    # upgraded_at = first-upgrade time (COALESCE preserves it).
    # last_payment_at = most recent successful capture (overwritten each time).
    # Both NULL for users who never paid.
    user_cols = {row[1] for row in c.execute("PRAGMA table_info(users)").fetchall()}
    if "last_payment_at" not in user_cols:
        c.execute("ALTER TABLE users ADD COLUMN last_payment_at TEXT")

    # Migrate the orders table to drop the NOT NULL on paypal_order_id.
    # The pre-Creem schema declared `paypal_order_id TEXT UNIQUE NOT NULL`,
    # but Creem orders need it to be NULL.  SQLite's ALTER TABLE cannot
    # drop a NOT NULL constraint, so the only fix is the standard
    # "table-rebuild" recipe: rename old → create new → copy → drop old.
    # All inside one transaction so it's atomic; if anything throws, the
    # rename never happens and the old table is untouched.
    col_info = {r[1]: r for r in c.execute("PRAGMA table_info(orders)").fetchall()}
    if col_info.get("paypal_order_id") and col_info["paypal_order_id"][3] == 1:
        logger.warning("Migrating orders table: dropping NOT NULL on paypal_order_id")
        c.execute("PRAGMA foreign_keys=OFF")  # avoid FK violations during the swap
        c.executescript("""
            BEGIN;
            CREATE TABLE orders_new (
                id                INTEGER PRIMARY KEY AUTOINCREMENT,
                user_google_id    TEXT NOT NULL,
                paypal_order_id   TEXT UNIQUE,
                creem_checkout_id TEXT,
                plan_id           TEXT NOT NULL,
                amount            TEXT NOT NULL,
                currency          TEXT NOT NULL DEFAULT 'USD',
                status            TEXT NOT NULL DEFAULT 'pending',
                provider          TEXT NOT NULL DEFAULT 'paypal',
                created_at        TEXT NOT NULL DEFAULT (datetime('now')),
                captured_at       TEXT,
                FOREIGN KEY (user_google_id) REFERENCES users(google_id)
            );
            INSERT INTO orders_new
                (id, user_google_id, paypal_order_id, creem_checkout_id,
                 plan_id, amount, currency, status, provider, created_at, captured_at)
            SELECT id, user_google_id, paypal_order_id, creem_checkout_id,
                   plan_id, amount, currency, status, provider, created_at, captured_at
            FROM orders;
            DROP TABLE orders;
            ALTER TABLE orders_new RENAME TO orders;
            CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_google_id);
            CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_creem_id ON orders(creem_checkout_id);
            COMMIT;
        """)
        c.execute("PRAGMA foreign_keys=ON")


# ---------- Users ----------

def upsert_user(google_id: str, email: str, name: str = None, picture: str = None) -> dict:
    """Insert user if new, otherwise update name/picture/email. Returns the row."""
    c = conn()
    # SQLite UPSERT
    c.execute("""
        INSERT INTO users (google_id, email, name, picture)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(google_id) DO UPDATE SET
            email = excluded.email,
            name = excluded.name,
            picture = excluded.picture
    """, (google_id, email, name, picture))
    return get_user(google_id)


def get_user(google_id: str) -> dict | None:
    c = conn()
    row = c.execute(
        "SELECT google_id, email, name, picture, tier, created_at, upgraded_at, last_payment_at "
        "FROM users WHERE google_id = ?",
        (google_id,),
    ).fetchone()
    if not row:
        return None
    return {
        "google_id": row[0], "email": row[1], "name": row[2], "picture": row[3],
        "tier": row[4], "created_at": row[5], "upgraded_at": row[6], "last_payment_at": row[7],
    }


def set_user_tier(google_id: str, tier: str):
    """Upgrade/downgrade a user's tier. Sets two timestamps (A4):

    - upgraded_at:       first-upgrade time, COALESCE-preserved across repeat
                         payments. Use for "member since" / loyalty metrics.
    - last_payment_at:   most recent successful capture. Updated on every
                         successful payment. Use for churn / renewal analytics.

    Both NULL for users who never paid (free tier).
    """
    c = conn()
    c.execute(
        "UPDATE users SET tier = ?, "
        "upgraded_at = COALESCE(upgraded_at, datetime('now')), "
        "last_payment_at = datetime('now') "
        "WHERE google_id = ?",
        (tier, google_id),
    )


# ---------- Orders ----------

def create_order(user_google_id: str, paypal_order_id: str, plan_id: str, amount: str) -> int:
    c = conn()
    cur = c.execute(
        "INSERT INTO orders (user_google_id, paypal_order_id, plan_id, amount) VALUES (?, ?, ?, ?)",
        (user_google_id, paypal_order_id, plan_id, amount),
    )
    return cur.lastrowid


def get_order_by_paypal_id(paypal_order_id: str) -> dict | None:
    c = conn()
    row = c.execute(
        "SELECT id, user_google_id, paypal_order_id, plan_id, amount, currency, status, "
        "created_at, captured_at, refunded_at, refund_id "
        "FROM orders WHERE paypal_order_id = ?",
        (paypal_order_id,),
    ).fetchone()
    if not row:
        return None
    return {
        "id": row[0], "user_google_id": row[1], "paypal_order_id": row[2],
        "plan_id": row[3], "amount": row[4], "currency": row[5], "status": row[6],
        "created_at": row[7], "captured_at": row[8],
        "refunded_at": row[9], "refund_id": row[10],
    }


def mark_order_completed(paypal_order_id: str):
    c = conn()
    c.execute(
        "UPDATE orders SET status = 'completed', captured_at = datetime('now') WHERE paypal_order_id = ? AND status != 'completed'",
        (paypal_order_id,),
    )


def mark_order_refunded(paypal_order_id: str, refund_id: str):
    """Mark a previously-completed PayPal order as refunded.

    Idempotent: if status is already 'refunded', leaves refunded_at + refund_id
    intact (so a re-fired refund webhook doesn't overwrite the original
    refund timestamp).

    The handler also calls `downgrade_user_to_free` separately after this,
    so order status and user.tier are updated in two distinct steps.
    """
    c = conn()
    c.execute(
        "UPDATE orders SET status = 'refunded', "
        "refunded_at = COALESCE(refunded_at, datetime('now')), "
        "refund_id = COALESCE(refund_id, ?) "
        "WHERE paypal_order_id = ? AND status = 'completed'",
        (refund_id, paypal_order_id),
    )


def downgrade_user_to_free(google_id: str):
    """Refund-only path: set tier=free without touching last_payment_at or
    upgraded_at. Preserves payment history (last_payment_at stays set so
    churn / cohort analytics see the original capture) and the user's
    "member since" timestamp (upgraded_at is COALESCE-preserved in
    set_user_tier but we never reset it here either, so a refunded user
    can re-subscribe and the original "first upgrade" date stays accurate
    — that's a deliberate product decision: "you were first pro on date X,
    even if you refunded later"). See also set_user_tier (the upgrade path).
    """
    c = conn()
    c.execute("UPDATE users SET tier = 'free' WHERE google_id = ?", (google_id,))


def find_active_completed_order(user_google_id: str) -> dict | None:
    """Return the user's most recent non-refunded completed order, or None.

    Used by the refund handler to decide whether the user still has any
    active paid subscription after a refund. If None → safe to downgrade
    to free. If a row exists → user has another live paid order, keep
    the current tier (we don't know which plan it's for; the user may
    have intentionally moved from monthly to annual, or have two
    subscriptions for some reason, etc).
    """
    c = conn()
    row = c.execute(
        "SELECT id, user_google_id, paypal_order_id, plan_id, amount, currency, status, created_at, captured_at "
        "FROM orders "
        "WHERE user_google_id = ? AND status = 'completed' "
        "ORDER BY captured_at DESC LIMIT 1",
        (user_google_id,),
    ).fetchone()
    if not row:
        return None
    return {
        "id": row[0], "user_google_id": row[1], "paypal_order_id": row[2],
        "plan_id": row[3], "amount": row[4], "currency": row[5], "status": row[6],
        "created_at": row[7], "captured_at": row[8],
    }


def find_pending_paypal_order(user_google_id: str, plan_id: str) -> dict | None:
    """Find the most recent pending PayPal order for this user+plan.

    Used by the webhook handler as a fallback when supplementary_data.order_id
    doesn't match any DB row (race condition, deleted order, etc). The
    custom_id we passed at create-order ("google_id:plan_id") is the canonical
    link, and we pick the latest pending PayPal row.
    """
    c = conn()
    row = c.execute(
        "SELECT id, user_google_id, paypal_order_id, plan_id, amount, currency, status, created_at "
        "FROM orders "
        "WHERE user_google_id = ? AND plan_id = ? AND provider = 'paypal' AND status = 'pending' "
        "ORDER BY id DESC LIMIT 1",
        (user_google_id, plan_id),
    ).fetchone()
    if not row:
        return None
    return {
        "id": row[0], "user_google_id": row[1], "paypal_order_id": row[2],
        "plan_id": row[3], "amount": row[4], "currency": row[5], "status": row[6],
        "created_at": row[7],
    }


def list_user_orders(google_id: str, limit: int = 20) -> list[dict]:
    c = conn()
    rows = c.execute(
        "SELECT provider, paypal_order_id, creem_checkout_id, plan_id, amount, currency, status, created_at, captured_at "
        "FROM orders WHERE user_google_id = ? ORDER BY id DESC LIMIT ?",
        (google_id, limit),
    ).fetchall()
    return [
        {
            "provider": r[0],
            "order_id": r[1] or r[2],  # whichever is non-null
            "plan_id": r[3], "amount": r[4], "currency": r[5],
            "status": r[6], "created_at": r[7], "captured_at": r[8],
        }
        for r in rows
    ]


# ---------- Creem orders ----------

def create_creem_order(user_google_id: str, creem_checkout_id: str, plan_id: str, amount: str) -> int:
    """Create a pending Creem order. The webhook will mark it completed on payment."""
    c = conn()
    cur = c.execute(
        "INSERT INTO orders (user_google_id, creem_checkout_id, plan_id, amount, provider) "
        "VALUES (?, ?, ?, ?, 'creem')",
        (user_google_id, creem_checkout_id, plan_id, amount),
    )
    return cur.lastrowid


def get_order_by_creem_id(creem_checkout_id: str) -> dict | None:
    c = conn()
    row = c.execute(
        "SELECT id, user_google_id, creem_checkout_id, plan_id, amount, currency, status, created_at, captured_at "
        "FROM orders WHERE creem_checkout_id = ?",
        (creem_checkout_id,),
    ).fetchone()
    if not row:
        return None
    return {
        "id": row[0], "user_google_id": row[1], "creem_checkout_id": row[2],
        "plan_id": row[3], "amount": row[4], "currency": row[5], "status": row[6],
        "created_at": row[7], "captured_at": row[8],
    }


def mark_creem_order_completed(creem_checkout_id: str):
    c = conn()
    c.execute(
        "UPDATE orders SET status = 'completed', captured_at = datetime('now') "
        "WHERE creem_checkout_id = ? AND status != 'completed'",
        (creem_checkout_id,),
    )


# ---------- Lemon Squeezy orders ----------

def create_ls_order(user_google_id: str, ls_checkout_id: str, plan_id: str, amount: str, currency: str = "CNY") -> int:
    """Create a pending LS order. The webhook will mark it completed on payment."""
    c = conn()
    cur = c.execute(
        "INSERT INTO orders (user_google_id, ls_checkout_id, plan_id, amount, currency, provider) "
        "VALUES (?, ?, ?, ?, ?, 'lemonsqueezy')",
        (user_google_id, ls_checkout_id, plan_id, amount, currency),
    )
    return cur.lastrowid


def get_order_by_ls_id(ls_checkout_id: str) -> dict | None:
    c = conn()
    row = c.execute(
        "SELECT id, user_google_id, ls_checkout_id, plan_id, amount, currency, status, created_at, captured_at "
        "FROM orders WHERE ls_checkout_id = ?",
        (ls_checkout_id,),
    ).fetchone()
    if not row:
        return None
    return {
        "id": row[0], "user_google_id": row[1], "ls_checkout_id": row[2],
        "plan_id": row[3], "amount": row[4], "currency": row[5], "status": row[6],
        "created_at": row[7], "captured_at": row[8],
    }


def mark_ls_order_completed(ls_checkout_id: str):
    c = conn()
    c.execute(
        "UPDATE orders SET status = 'completed', captured_at = datetime('now') "
        "WHERE ls_checkout_id = ? AND status != 'completed'",
        (ls_checkout_id,),
    )


def find_pending_ls_order(user_google_id: str, plan_id: str) -> dict | None:
    """Find the most recent pending LS order for this user+plan.

    Used by the webhook handler, which can't match by ls_checkout_id (because
    LS sends a different id - the order id - in the webhook payload). The
    custom data (google_id, plan_id) we passed at checkout-creation is the
    canonical link, and we pick the latest pending row.
    """
    c = conn()
    row = c.execute(
        "SELECT id, user_google_id, ls_checkout_id, plan_id, amount, currency, status, created_at "
        "FROM orders "
        "WHERE user_google_id = ? AND plan_id = ? AND provider = 'lemonsqueezy' AND status = 'pending' "
        "ORDER BY id DESC LIMIT 1",
        (user_google_id, plan_id),
    ).fetchone()
    if not row:
        return None
    return {
        "id": row[0], "user_google_id": row[1], "ls_checkout_id": row[2],
        "plan_id": row[3], "amount": row[4], "currency": row[5], "status": row[6],
        "created_at": row[7],
    }


def record_ls_order_by_email(user_google_id: str, ls_checkout_id: str, plan_id: str, amount: str, currency: str) -> int:
    """Create a completed LS order row from webhook data when no pending row
    existed (the "fallback" path). Used when the webhook arrives but we
    somehow missed the create-checkout call (race, lost row, etc).
    """
    c = conn()
    cur = c.execute(
        "INSERT INTO orders (user_google_id, ls_checkout_id, plan_id, amount, currency, provider, status) "
        "VALUES (?, ?, ?, ?, ?, 'lemonsqueezy', 'completed')",
        (user_google_id, ls_checkout_id, plan_id, amount, currency),
    )
    return cur.lastrowid


# ---------- Transcription History ----------

def save_transcription(
    user_google_id,
    source_url,
    source_filename,
    title,
    text,
    segments_json,
    language,
    duration_s,
    status="done",
    error_message=None,
):
    """Save a completed (or errored) transcription to DB. Returns row id."""
    c = conn()
    cur = c.execute(
        "INSERT INTO transcriptions "
        "(user_google_id, source_url, source_filename, title, text, segments_json, "
        "language, duration_s, status, error_message) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (user_google_id, source_url, source_filename, title, text,
         segments_json, language, duration_s, status, error_message),
    )
    return cur.lastrowid


def get_transcription(trans_id):
    """Get a single transcription by id."""
    c = conn()
    row = c.execute(
        "SELECT id, user_google_id, source_url, source_filename, title, "
        "text, segments_json, language, duration_s, status, error_message, created_at "
        "FROM transcriptions WHERE id = ?",
        (trans_id,),
    ).fetchone()
    if not row:
        return None
    return {
        "id": row[0], "user_google_id": row[1],
        "source_url": row[2], "source_filename": row[3], "title": row[4],
        "text": row[5], "segments_json": row[6], "language": row[7],
        "duration_s": row[8], "status": row[9], "error_message": row[10],
        "created_at": row[11],
    }


def list_user_transcriptions(user_google_id, limit=50, offset=0):
    """List transcriptions for a user, newest first. Returns summary (no text/segments)."""
    c = conn()
    rows = c.execute(
        "SELECT id, source_url, source_filename, title, language, duration_s, "
        "status, error_message, created_at "
        "FROM transcriptions WHERE user_google_id = ? "
        "ORDER BY created_at DESC LIMIT ? OFFSET ?",
        (user_google_id, limit, offset),
    ).fetchall()
    return [
        {
            "id": r[0], "source_url": r[1], "source_filename": r[2], "title": r[3],
            "language": r[4], "duration_s": r[5], "status": r[6],
            "error_message": r[7], "created_at": r[8],
        }
        for r in rows
    ]


def count_user_transcriptions(user_google_id):
    c = conn()
    row = c.execute(
        "SELECT COUNT(*) FROM transcriptions WHERE user_google_id = ?",
        (user_google_id,),
    ).fetchone()
    return row[0]


def delete_transcription(trans_id, user_google_id):
    """Delete a transcription (only if it belongs to the user). Returns True if deleted."""
    c = conn()
    cur = c.execute(
        "DELETE FROM transcriptions WHERE id = ? AND user_google_id = ?",
        (trans_id, user_google_id),
    )
    return cur.rowcount > 0


# ---------- AI feature usage tracking ----------

_AI_MONTH = None  # cache current month string


def _current_month() -> str:
    """Return 'YYYY-MM' for the current UTC time."""
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).strftime("%Y-%m")


def get_ai_usage(user_key: str, feature: str) -> int:
    """Return how many times this user/IP has used a feature this month."""
    c = conn()
    row = c.execute(
        "SELECT count FROM ai_usage WHERE user_key = ? AND feature = ? AND month = ?",
        (user_key, feature, _current_month()),
    ).fetchone()
    return row[0] if row else 0


def increment_ai_usage(user_key: str, feature: str) -> int:
    """Increment usage count for a feature this month. Returns new count."""
    c = conn()
    month = _current_month()
    c.execute(
        "INSERT INTO ai_usage (user_key, feature, month, count) VALUES (?, ?, ?, 1) "
        "ON CONFLICT(user_key, feature, month) DO UPDATE SET count = count + 1",
        (user_key, feature, month),
    )
    row = c.execute(
        "SELECT count FROM ai_usage WHERE user_key = ? AND feature = ? AND month = ?",
        (user_key, feature, month),
    ).fetchone()
    return row[0] if row else 1
