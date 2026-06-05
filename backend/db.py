"""SQLite helpers for users + orders.

Single file DB, single connection per process (Flask is single-process for MVP).
Switch to a connection pool if we ever go multi-worker.
"""
import os
import sqlite3
import threading
import time
from pathlib import Path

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
        paypal_order_id TEXT UNIQUE NOT NULL,
        plan_id         TEXT NOT NULL,           -- pro / team
        amount          TEXT NOT NULL,           -- "8.00" / "20.00"
        currency        TEXT NOT NULL DEFAULT 'USD',
        status          TEXT NOT NULL DEFAULT 'pending',  -- pending / completed / failed
        created_at      TEXT NOT NULL DEFAULT (datetime('now')),
        captured_at     TEXT,
        FOREIGN KEY (user_google_id) REFERENCES users(google_id)
    );

    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_google_id);
    """)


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
        "SELECT google_id, email, name, picture, tier, created_at, upgraded_at FROM users WHERE google_id = ?",
        (google_id,),
    ).fetchone()
    if not row:
        return None
    return {
        "google_id": row[0], "email": row[1], "name": row[2], "picture": row[3],
        "tier": row[4], "created_at": row[5], "upgraded_at": row[6],
    }


def set_user_tier(google_id: str, tier: str):
    """Upgrade/downgrade a user's tier. Records upgraded_at on upward moves."""
    c = conn()
    c.execute(
        "UPDATE users SET tier = ?, upgraded_at = COALESCE(upgraded_at, datetime('now')) WHERE google_id = ?",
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
        "SELECT id, user_google_id, paypal_order_id, plan_id, amount, currency, status, created_at, captured_at "
        "FROM orders WHERE paypal_order_id = ?",
        (paypal_order_id,),
    ).fetchone()
    if not row:
        return None
    return {
        "id": row[0], "user_google_id": row[1], "paypal_order_id": row[2],
        "plan_id": row[3], "amount": row[4], "currency": row[5], "status": row[6],
        "created_at": row[7], "captured_at": row[8],
    }


def mark_order_completed(paypal_order_id: str):
    c = conn()
    c.execute(
        "UPDATE orders SET status = 'completed', captured_at = datetime('now') WHERE paypal_order_id = ? AND status != 'completed'",
        (paypal_order_id,),
    )


def list_user_orders(google_id: str, limit: int = 20) -> list[dict]:
    c = conn()
    rows = c.execute(
        "SELECT paypal_order_id, plan_id, amount, currency, status, created_at, captured_at "
        "FROM orders WHERE user_google_id = ? ORDER BY id DESC LIMIT ?",
        (google_id, limit),
    ).fetchall()
    return [
        {"paypal_order_id": r[0], "plan_id": r[1], "amount": r[2], "currency": r[3],
         "status": r[4], "created_at": r[5], "captured_at": r[6]}
        for r in rows
    ]
