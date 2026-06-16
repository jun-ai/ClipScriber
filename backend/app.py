"""ClipScriber API — Download audio + async transcribe to text + auth/payments."""
import os
import sys
import json
import base64
import tempfile
import subprocess
import threading
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

# Allow `python backend/app.py` (script) AND `python -m backend.app` (module)
# Both should find the sibling backend/ modules.
_BACKEND_PARENT = str(Path(__file__).resolve().parent.parent)
if _BACKEND_PARENT not in sys.path:
    sys.path.insert(0, _BACKEND_PARENT)

from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix

from backend import db, auth, paypal, creem, lemonsqueezy, ai, notifier as email_mod

# --- Sanitize access log URLs ---
# Werkzeug's default access logger prints full request URLs (including query
# string), which leaks Google OAuth `code` / PayPal `token` / token-like
# params into /var/log/clipscriber.log. This filter rewrites sensitive
# `key=...` values to `key=***` IN THE LOG ONLY — Python code (request.args,
# request.values) still gets the real values.
import logging
import re


class _SanitizeUrlFilter(logging.Filter):
    _SENSITIVE = ("code", "token", "access_token", "id_token", "secret")
    _PATTERN = re.compile(
        r"(" + "|".join(re.escape(k) for k in _SENSITIVE) + r")=([^&\s]+)"
    )

    def filter(self, record: logging.LogRecord) -> bool:
        msg = record.getMessage()
        if "=" in msg:
            msg = self._PATTERN.sub(r"\1=***", msg)
            record.msg = msg
            record.args = ()
        return True
# Run schema migrations at startup (NOT lazy on first DB call).  The migration
# that drops NOT NULL on orders.paypal_order_id is a table-rebuild and needs
# to happen BEFORE the first Creem order write — otherwise the user gets a
# confusing 500.  conn() initializes _CONN and runs _init_schema, which is
# idempotent — safe to call even on every restart.
db.conn()

# Install the URL sanitizer on werkzeug's access logger.
# Affects what gets WRITTEN to /var/log/clipscriber.log only — request.args
# in Python code still gets the real values (so OAuth callback / PayPal
# capture-order flow is unaffected).
logging.getLogger("werkzeug").addFilter(_SanitizeUrlFilter())

app = Flask(__name__)
# Trust the X-Forwarded-Proto / X-Forwarded-Host headers from 1 proxy hop
# (Cloudflare Tunnel). Without this, request.host_url returns http:// even
# when the user is hitting https:// — breaking OAuth redirect_uri matching.
app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)
# Support credentialed CORS so the session cookie is sent on cross-origin
# requests from clipscriber.com to api.clipscriber.com.
SITE_ORIGIN = os.getenv("SITE_URL", "https://clipscriber.com").rstrip("/")
CORS(app, supports_credentials=True, origins=[SITE_ORIGIN, "http://localhost:8787"], allow_headers=["Content-Type"])
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB


# JSON error handlers — Flask's default 404/405/500 pages are HTML, but this
# is a JSON API and clients should never get HTML back. Adding these also
# stops stack traces leaking via the default 500 page if DEBUG is ever
# toggled on by mistake.
@app.errorhandler(404)
def _err_404(e):
    return jsonify({"error": "Not found"}), 404


@app.errorhandler(405)
def _err_405(e):
    return jsonify({"error": "Method not allowed"}), 405


@app.errorhandler(413)
def _err_413(e):
    return jsonify({"error": "Payload too large (max 100MB)"}), 413


@app.errorhandler(500)
def _err_500(e):
    # Don't echo exception details — they're already in /var/log/clipscriber.log
    return jsonify({"error": "Internal server error"}), 500

YT_DLP = "/root/projects/clipscriber/venv/bin/yt-dlp"
DOWNLOAD_DIR = Path("/tmp/clipscriber-downloads")
DOWNLOAD_DIR.mkdir(exist_ok=True)
PROXY = os.getenv("TIKTOK_PROXY", "").strip()

# Lazy-loaded Whisper model
_whisper_model = None
_model_lock = threading.Lock()


def get_whisper():
    global _whisper_model
    if _whisper_model is None:
        with _model_lock:
            if _whisper_model is None:
                from faster_whisper import WhisperModel
                _whisper_model = WhisperModel("small", device="cpu", compute_type="int8")
    return _whisper_model


# Async job storage (in-memory; OK for single-process MVP)
JOBS = {}
JOB_LOCK = threading.Lock()
JOB_TTL = 3600  # 1 hour


def cleanup_jobs():
    """Remove jobs older than TTL."""
    now = time.time()
    with JOB_LOCK:
        stale = [jid for jid, j in JOBS.items() if now - j.get("created", 0) > JOB_TTL]
        for jid in stale:
            JOBS.pop(jid, None)


# ---------- Usage limits (free tier: N transcriptions per UTC day per IP) ----------
DAILY_LIMIT = 5  # Free tier: 5 transcriptions per UTC day per IP/user


# AI feature limits per tier: -1 = unlimited, 0 = blocked, N = N per month
AI_LIMITS = {
    'free': {'chapters': 5, 'mindmap': 1, 'qa': 0},
    'pro':  {'chapters': -1, 'mindmap': -1, 'qa': 50},
    'team': {'chapters': -1, 'mindmap': -1, 'qa': -1},
}


def _check_ai_feature(feature_id: str, display_name: str):
    """Check if the current user can use an AI feature.

    Free users get a monthly quota (chapters: 5, mindmap: 1, Q&A: 0).
    Pro users get unlimited chapters/mindmaps + 50 Q&A/month.
    Team users get unlimited everything.

    Returns a Flask 402 response if blocked, None if allowed.
    On success, increments the usage counter.
    """
    user = auth.current_user()
    tier = "free"
    user_key = get_client_ip()  # fallback for anonymous
    if user:
        u = db.get_user(user["google_id"])
        if u:
            tier = u.get("tier", "free")
            user_key = user["google_id"]

    limits = AI_LIMITS.get(tier, AI_LIMITS['free'])
    limit = limits.get(feature_id, 0)

    # Unlimited
    if limit == -1:
        return None

    # Blocked entirely
    if limit == 0:
        return jsonify({
            "error": f"{display_name} is a Pro feature. Upgrade to Pro to unlock.",
            "code": "pro_required",
        }), 402

    # Quota check
    used = db.get_ai_usage(user_key, feature_id)
    if used >= limit:
        return jsonify({
            "error": f"You've used all {limit} free {display_name} this month. Upgrade to Pro for unlimited access.",
            "code": "quota_exceeded",
        }), 402

    # Allowed — increment counter
    db.increment_ai_usage(user_key, feature_id)
    return None


def _require_paid(feature_name: str):
    """Simple Pro/Team check for non-AI features (e.g. SRT/VTT/DOCX export).
    Returns 402 response if free, None if allowed."""
    user = auth.current_user()
    tier = "free"
    if user:
        u = db.get_user(user["google_id"])
        if u:
            tier = u.get("tier", "free")
    if tier == "free":
        return jsonify({
            "error": f"{feature_name} is a Pro feature. Upgrade to Pro to unlock.",
            "code": "pro_required",
        }), 402
    return None
USAGE = {}  # ip -> {"date": "YYYY-MM-DD", "count": int}
USAGE_LOCK = threading.Lock()


def get_client_ip():
    """Real client IP behind Cloudflare tunnel.

    CF-Connecting-IP is set by Cloudflare edge and survives the tunnel.
    X-Forwarded-For is a fallback (first IP in the list is the original client).
    request.remote_addr is the tunnel's own IP — useless for distinguishing
    users, but a safe default.
    """
    return (
        request.headers.get("CF-Connecting-IP", "").strip()
        or (request.headers.get("X-Forwarded-For", "").split(",")[0].strip())
        or request.remote_addr
        or "unknown"
    )


def _next_utc_midnight_iso() -> str:
    tomorrow = datetime.now(timezone.utc).date().toordinal() + 1
    ts = datetime.fromordinal(tomorrow).replace(tzinfo=timezone.utc)
    return ts.isoformat().replace("+00:00", "Z")


def get_usage(ip: str) -> dict:
    """Return current usage record for an IP. Does NOT increment."""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    with USAGE_LOCK:
        rec = USAGE.get(ip)
        if rec and rec["date"] == today:
            used = rec["count"]
        else:
            used = 0
    return {
        "used": used,
        "limit": DAILY_LIMIT,
        "remaining": max(0, DAILY_LIMIT - used),
        "reset_at": _next_utc_midnight_iso(),
    }


def get_user_usage_and_tier(google_id: str, ip: str) -> tuple[str, dict]:
    """Compute current tier + usage for the requester.

    Logged-in users: tier is user.tier; usage is keyed by user id (free: 2/day).
    Anonymous users: tier='free', usage is keyed by IP (2/day).
    """
    user = db.get_user(google_id) if google_id else None
    if user:
        tier = user["tier"]
        key = f"user:{google_id}"
    else:
        tier = "free"
        key = f"ip:{ip}"

    if tier in ("pro", "team"):
        # Paid: unlimited. Return large remaining and special limit string.
        return tier, {
            "used": 0,
            "limit": "unlimited",
            "remaining": "unlimited",
            "reset_at": None,
            "tier": tier,
        }

    # Free tier: 2/day by key
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    with USAGE_LOCK:
        rec = USAGE.get(key)
        if rec and rec["date"] == today:
            used = rec["count"]
        else:
            used = 0
    return tier, {
        "used": used,
        "limit": DAILY_LIMIT,
        "remaining": max(0, DAILY_LIMIT - used),
        "reset_at": _next_utc_midnight_iso(),
        "tier": tier,
    }


def check_and_increment_usage(ip: str, google_id: str = None) -> tuple[bool, dict]:
    """Atomically increment counter if under limit. Returns (allowed, usage).

    Bypassed entirely for pro/team users.
    """
    user = db.get_user(google_id) if google_id else None
    if user and user["tier"] in ("pro", "team"):
        return True, {
            "used": 0,
            "limit": "unlimited",
            "remaining": "unlimited",
            "reset_at": None,
            "tier": user["tier"],
        }

    key = f"user:{google_id}" if google_id else f"ip:{ip}"
    tier = "free"
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    with USAGE_LOCK:
        rec = USAGE.get(key)
        if rec and rec["date"] == today and rec["count"] >= DAILY_LIMIT:
            usage = {
                "used": rec["count"],
                "limit": DAILY_LIMIT,
                "remaining": 0,
                "reset_at": _next_utc_midnight_iso(),
                "tier": tier,
            }
            return False, usage
        if rec and rec["date"] == today:
            rec["count"] += 1
            used = rec["count"]
        else:
            USAGE[key] = {"date": today, "count": 1}
            used = 1
        # Lazy cleanup
        stale = [k for k, v in USAGE.items() if v["date"] != today]
        for k in stale:
            USAGE.pop(k, None)
    usage = {
        "used": used,
        "limit": DAILY_LIMIT,
        "remaining": max(0, DAILY_LIMIT - used),
        "reset_at": _next_utc_midnight_iso(),
        "tier": tier,
    }
    return True, usage


# ---------- Health ----------
@app.route("/health")
def health():
    user = auth.current_user()
    _, usage = get_user_usage_and_tier(user["google_id"] if user else None, get_client_ip())
    return jsonify({
        "status": "ok",
        "ytdlp": _ytdlp_version(),
        "whisper_loaded": _whisper_model is not None,
        "proxy_configured": bool(PROXY),
        "proxy_host": PROXY.split("@")[-1] if PROXY else "none",
        "active_jobs": len([j for j in JOBS.values() if j["status"] == "processing"]),
        "usage": usage,
        "auth": {
            "google_configured": bool(auth.GOOGLE_CLIENT_ID and auth.GOOGLE_CLIENT_SECRET),
            "dev_auth_enabled": auth.DEV_AUTH_ENABLED,
        },
        "paypal_configured": bool(paypal.PAYPAL_CLIENT_ID and paypal.PAYPAL_SECRET),
        "creem_configured": creem.is_configured(),
        "creem_test_mode": creem.CREEM_TEST_MODE,
        "creem_base_url": creem.CREEM_BASE_URL,
        "lemonsqueezy_configured": lemonsqueezy.is_configured(),
        "ai_configured": ai.is_configured(),
    })


# ---------- Usage (read-only, no increment) ----------
@app.route("/api/usage")
def usage():
    """Return current usage for the calling user/IP. Does NOT count as a use."""
    user = auth.current_user()
    google_id = user["google_id"] if user else None
    ip = get_client_ip()
    _, info = get_user_usage_and_tier(google_id, ip)
    resp = jsonify(info)
    if isinstance(info["limit"], int):
        resp.headers["X-Usage-Limit"] = str(info["limit"])
    resp.headers["X-Usage-Used"] = str(info["used"])
    resp.headers["X-Usage-Tier"] = info["tier"]
    return resp


# ---------- Auth (Google OAuth + session) ----------
@app.route("/api/auth/login")
def auth_login():
    return auth.login()


@app.route("/api/auth/callback")
def auth_callback():
    return auth.callback()


@app.route("/api/auth/me")
def auth_me():
    return auth.me()


@app.route("/api/auth/logout", methods=["POST"])
def auth_logout():
    return auth.logout()


@app.route("/api/auth/dev-login")
def auth_dev_login():
    """DEV_AUTH=1 only. Create a session without going through Google."""
    return auth.dev_login()


# ---------- PayPal ----------
@app.route("/api/paypal/create-order", methods=["POST"])
def paypal_create():
    user, err = auth.current_user_required()
    if err:
        return err
    return paypal.create_order(user)


@app.route("/api/paypal/capture-order", methods=["POST"])
def paypal_capture():
    user, err = auth.current_user_required()
    if err:
        return err
    return paypal.capture_order(user)


@app.route("/api/paypal/orders", methods=["GET"])
def paypal_orders():
    user, err = auth.current_user_required()
    if err:
        return err
    return paypal.list_orders(user)


@app.route("/api/paypal/webhook", methods=["POST"])
def paypal_webhook():
    """Public endpoint — no auth. Signature verified inside."""
    return paypal.webhook()


# ---------- Creem ----------
@app.route("/api/creem/create-checkout", methods=["POST"])
def creem_create():
    user, err = auth.current_user_required()
    if err:
        return err
    return creem.create_checkout(user)


@app.route("/api/creem/webhook", methods=["POST"])
def creem_webhook():
    """Public endpoint — no auth. Signature is verified inside."""
    return creem.webhook()


# ---------- Lemon Squeezy ----------
@app.route("/api/lemonsqueezy/create-checkout", methods=["POST"])
def ls_create():
    user, err = auth.current_user_required()
    if err:
        return err
    return lemonsqueezy.create_checkout(user)


@app.route("/api/lemonsqueezy/webhook", methods=["POST"])
def ls_webhook():
    """Public endpoint — no auth. Signature is verified inside."""
    return lemonsqueezy.webhook()


# ---------- Async job endpoints ----------
@app.route("/api/transcribe-async", methods=["POST"])
def transcribe_async():
    """Kick off async transcription. Returns job_id immediately."""
    cleanup_jobs()

    # Usage limit: free tier caps daily transcriptions per user/IP.
    # Pro/team users bypass entirely.
    user = auth.current_user()
    google_id = user["google_id"] if user else None
    ip = get_client_ip()
    allowed, usage = check_and_increment_usage(ip, google_id)
    if not allowed:
        return jsonify({
            "error": f"Daily limit reached ({DAILY_LIMIT} transcriptions per day). Resets at UTC midnight. Upgrade to Pro for unlimited.",
            "code": "daily_limit",
            "usage": usage,
        }), 429

    job_id = str(uuid.uuid4())[:8]
    JOBS[job_id] = {
        "status": "processing",
        "stage": "queued",
        "created": time.time(),
        "result": None,
        "error": None,
        "user_google_id": google_id,   # for DB persistence
        "source_url": None,            # set below for URL jobs
        "source_filename": None,       # set below for file uploads
    }

    # Parse input — JSON body with URL, or multipart with file
    if request.content_type and "multipart" in request.content_type:
        if 'file' not in request.files:
            JOBS[job_id]["status"] = "error"
            JOBS[job_id]["error"] = "No file uploaded"
            return jsonify({"error": "No file uploaded"}), 400
        file = request.files['file']
        if file.filename == '':
            JOBS[job_id]["status"] = "error"
            JOBS[job_id]["error"] = "Empty filename"
            return jsonify({"error": "Empty filename"}), 400
        suffix = Path(file.filename).suffix or ".mp3"
        with tempfile.NamedTemporaryFile(suffix=suffix, dir=str(DOWNLOAD_DIR), delete=False) as tmp:
            file.save(tmp.name)
            audio_path = tmp.name
        JOBS[job_id]["source_filename"] = file.filename  # for DOCX metadata
        thread = threading.Thread(
            target=_run_job_file,
            args=(job_id, audio_path, file.filename),
            daemon=True,
        )
    else:
        data = request.get_json(silent=True) or {}
        url = data.get("url", "").strip()
        if not url:
            JOBS[job_id]["status"] = "error"
            JOBS[job_id]["error"] = "Missing url"
            return jsonify({"error": "Missing url"}), 400
        JOBS[job_id]["source_url"] = url  # for DOCX metadata
        thread = threading.Thread(
            target=_run_job_url,
            args=(job_id, url),
            daemon=True,
        )

    thread.start()
    return jsonify({
        "job_id": job_id,
        "status": "processing",
        "status_url": f"/api/jobs/{job_id}",
        "poll_interval_ms": 2000,
        "usage": usage,
    })


@app.route("/api/jobs/<job_id>")
def get_job(job_id):
    job = JOBS.get(job_id)
    if not job:
        return jsonify({"error": "Job not found or expired"}), 404
    response = {
        "job_id": job_id,
        "status": job["status"],
        "stage": job.get("stage"),
        "created": job["created"],
        "elapsed_s": round(time.time() - job["created"], 1),
    }
    if job["status"] == "done":
        response["result"] = job["result"]
    elif job["status"] == "error":
        response["error"] = job.get("error")
    return jsonify(response)


@app.route("/api/jobs/<job_id>/download/<format>")
def download_job(job_id, format):
    """Download completed job as plain text (.txt) or subtitle (.srt)."""
    job = JOBS.get(job_id)
    if not job:
        return jsonify({"error": "Job not found or expired"}), 404
    if job["status"] != "done":
        return jsonify({"error": "Job not complete yet"}), 409

    segments = job["result"].get("segments", [])
    # Non-TXT formats require Pro/Team
    if format != "txt":
        blocked = _require_paid(format.upper() + " export")
        if blocked:
            return blocked
    if format == "txt":
        content = segments_to_text(segments)
        filename = "transcription.txt"
        mime = "text/plain; charset=utf-8"
    elif format == "srt":
        content = segments_to_srt(segments)
        filename = "transcription.srt"
        mime = "text/plain; charset=utf-8"
    elif format == "vtt":
        content = segments_to_vtt(segments)
        filename = "transcription.vtt"
        mime = "text/vtt; charset=utf-8"
    elif format == "docx":
        content = segments_to_docx(
            segments,
            source_url=job.get("source_url"),
            source_filename=job.get("source_filename"),
            language=job["result"].get("language"),
            duration_s=job["result"].get("duration"),
        )
        filename = "transcription.docx"
        mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    else:
        return jsonify({"error": "Unknown format (use txt, srt, vtt, or docx)"}), 400

    return Response(
        content,
        mimetype=mime,
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


# ---------- Transcription History (persisted) ----------

@app.route("/api/transcriptions", methods=["GET"])
def list_transcriptions():
    """List transcription history for the current user."""
    user = auth.current_user()
    if not user:
        return jsonify({"error": "Login required"}), 401
    limit = request.args.get("limit", 50, type=int)
    offset = request.args.get("offset", 0, type=int)
    limit = min(limit, 100)
    items = db.list_user_transcriptions(user["google_id"], limit=limit, offset=offset)
    total = db.count_user_transcriptions(user["google_id"])
    return jsonify({"items": items, "total": total, "limit": limit, "offset": offset})


@app.route("/api/transcriptions/<int:trans_id>", methods=["GET"])
def get_transcription_detail(trans_id):
    """Get a single transcription with full text."""
    user = auth.current_user()
    if not user:
        return jsonify({"error": "Login required"}), 401
    row = db.get_transcription(trans_id)
    if not row or row["user_google_id"] != user["google_id"]:
        return jsonify({"error": "Not found"}), 404
    # Parse segments_json back to list
    segments = json.loads(row["segments_json"]) if row.get("segments_json") else []
    return jsonify({
        "id": row["id"],
        "source_url": row["source_url"],
        "source_filename": row["source_filename"],
        "title": row["title"],
        "text": row["text"],
        "segments": segments,
        "language": row["language"],
        "duration_s": row["duration_s"],
        "status": row["status"],
        "error_message": row["error_message"],
        "created_at": row["created_at"],
    })


@app.route("/api/transcriptions/<int:trans_id>/download/<format>", methods=["GET"])
def download_transcription(trans_id, format):
    """Download a persisted transcription as txt or srt."""
    user = auth.current_user()
    if not user:
        return jsonify({"error": "Login required"}), 401
    row = db.get_transcription(trans_id)
    if not row or row["user_google_id"] != user["google_id"]:
        return jsonify({"error": "Not found"}), 404
    if row["status"] != "done":
        return jsonify({"error": "Transcription not complete"}), 409

    segments = json.loads(row["segments_json"]) if row.get("segments_json") else []
    # Non-TXT formats require Pro/Team
    if format != "txt":
        blocked = _require_paid(format.upper() + " export")
        if blocked:
            return blocked
    if format == "txt":
        content = segments_to_text(segments) if segments else row["text"]
        fname = "transcription.txt"
        mime = "text/plain; charset=utf-8"
    elif format == "srt":
        content = segments_to_srt(segments) if segments else row["text"]
        fname = "transcription.srt"
        mime = "text/plain; charset=utf-8"
    elif format == "vtt":
        content = segments_to_vtt(segments) if segments else row["text"]
        fname = "transcription.vtt"
        mime = "text/vtt; charset=utf-8"
    elif format == "docx":
        content = segments_to_docx(
            segments if segments else [],
            source_url=row.get("source_url"),
            source_filename=row.get("source_filename"),
            language=row.get("language"),
            duration_s=row.get("duration_s"),
        )
        fname = "transcription.docx"
        mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    else:
        return jsonify({"error": "Unknown format (use txt, srt, vtt, or docx)"}), 400

    return Response(
        content,
        mimetype=mime,
        headers={"Content-Disposition": f"attachment; filename={fname}"},
    )


@app.route("/api/transcriptions/<int:trans_id>", methods=["DELETE"])
def delete_transcription_route(trans_id):
    """Delete a transcription from history."""
    user = auth.current_user()
    if not user:
        return jsonify({"error": "Login required"}), 401
    deleted = db.delete_transcription(trans_id, user["google_id"])
    if not deleted:
        return jsonify({"error": "Not found"}), 404
    return jsonify({"ok": True})


def _persist_transcription(job_id, source_url=None, source_filename=None,
                           text=None, segments=None, info=None,
                           status="done", error_message=None):
    """Save transcription result to DB if user was logged in."""
    job = JOBS.get(job_id, {})
    gid = job.get("user_google_id")
    if not gid:
        return  # anonymous job — skip persistence
    try:
        segments_json = json.dumps(segments) if segments else None
        db.save_transcription(
            user_google_id=gid,
            source_url=source_url,
            source_filename=source_filename,
            title=None,
            text=text or "",
            segments_json=segments_json,
            language=info.get("language") if info else None,
            duration_s=info.get("duration") if info else None,
            status=status,
            error_message=error_message,
        )
        app.logger.info(f"Transcription persisted for user={gid[:8]}... job={job_id}")
    except Exception as e:
        app.logger.error(f"Failed to persist transcription job={job_id}: {e}")


def _run_job_url(job_id: str, url: str):
    """Background task: download URL → transcribe."""
    audio_path = None
    try:
        with JOB_LOCK:
            JOBS[job_id]["stage"] = "downloading"
        audio_path, _ = _download_audio_ytdlp(url)

        with JOB_LOCK:
            JOBS[job_id]["stage"] = "transcribing"
        segments, info = _transcribe_file(audio_path)

        text = segments_to_text(segments)
        with JOB_LOCK:
            JOBS[job_id]["status"] = "done"
            JOBS[job_id]["stage"] = "completed"
            JOBS[job_id]["result"] = {
                "text": text,
                "segments": segments,
                "language": info.get("language"),
                "duration": info.get("duration"),
                "segment_count": len(segments),
            }
        _persist_transcription(job_id, source_url=url, text=text,
                               segments=segments, info=info)
    except Exception as e:
        with JOB_LOCK:
            JOBS[job_id]["status"] = "error"
            JOBS[job_id]["error"] = str(e)
        _persist_transcription(job_id, source_url=url,
                               status="error", error_message=str(e))
    finally:
        if audio_path and os.path.exists(audio_path):
            try:
                os.unlink(audio_path)
            except OSError:
                pass


def _run_job_file(job_id: str, audio_path: str, filename: str = None):
    """Background task: transcribe uploaded file (convert video → mp3 first)."""
    converted_path = None
    try:
        # If file is a video, convert to mp3 first (faster + smaller)
        suffix = Path(audio_path).suffix.lower()
        if suffix in {".mp4", ".mov", ".webm", ".avi", ".mkv", ".flv", ".m4v"}:
            with JOB_LOCK:
                JOBS[job_id]["stage"] = "extracting_audio"
            converted_path = audio_path + ".mp3"
            result = subprocess.run([
                "ffmpeg", "-y", "-i", audio_path,
                "-vn", "-c:a", "libmp3lame", "-ab", "128k",
                "-ar", "44100", converted_path
            ], capture_output=True, timeout=60)
            if result.returncode != 0:
                raise RuntimeError(f"ffmpeg extract failed: {result.stderr[:300].decode('utf-8', 'replace')}")
            transcribe_path = converted_path
        else:
            transcribe_path = audio_path

        with JOB_LOCK:
            JOBS[job_id]["stage"] = "transcribing"
        segments, info = _transcribe_file(transcribe_path)

        text = segments_to_text(segments)
        with JOB_LOCK:
            JOBS[job_id]["status"] = "done"
            JOBS[job_id]["stage"] = "completed"
            JOBS[job_id]["result"] = {
                "text": text,
                "segments": segments,
                "language": info.get("language"),
                "duration": info.get("duration"),
                "segment_count": len(segments),
            }
        _persist_transcription(job_id, source_filename=filename, text=text,
                               segments=segments, info=info)
    except Exception as e:
        with JOB_LOCK:
            JOBS[job_id]["status"] = "error"
            JOBS[job_id]["error"] = str(e)
        _persist_transcription(job_id, source_filename=filename,
                               status="error", error_message=str(e))
    finally:
        for p in (audio_path, converted_path):
            if p and os.path.exists(p):
                try:
                    os.unlink(p)
                except OSError:
                    pass


# ---------- Sync endpoints (kept for backward compat / short jobs) ----------
@app.route("/api/download", methods=["POST"])
def download():
    data = request.get_json() or {}
    url = data.get("url", "").strip()
    if not url:
        return jsonify({"error": "Missing url"}), 400
    try:
        audio_path, title = _download_audio_ytdlp(url)
        with open(audio_path, "rb") as f:
            audio_bytes = f.read()
        os.unlink(audio_path)
        return jsonify({
            "success": True,
            "title": title,
            "size": len(audio_bytes),
            "audio_b64": base64.b64encode(audio_bytes).decode("ascii"),
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/upload", methods=["POST"])
def upload():
    if 'file' not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "Empty filename"}), 400
    try:
        suffix = Path(file.filename).suffix or ".mp4"
        with tempfile.NamedTemporaryFile(suffix=suffix, dir=str(DOWNLOAD_DIR), delete=False) as tmp:
            file.save(tmp.name)
            input_path = tmp.name
        out_path = input_path + ".mp3"
        subprocess.run([
            "ffmpeg", "-y", "-i", input_path,
            "-vn", "-c:a", "libmp3lame", "-ab", "128k",
            "-ar", "44100", out_path
        ], capture_output=True, timeout=60, check=True)
        with open(out_path, "rb") as f:
            audio_bytes = f.read()
        os.unlink(input_path)
        os.unlink(out_path)
        return jsonify({
            "success": True,
            "title": file.filename,
            "size": len(audio_bytes),
            "audio_b64": base64.b64encode(audio_bytes).decode("ascii"),
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/transcribe", methods=["POST"])
def transcribe():
    """Sync transcribe (kept for short files / debugging)."""
    if 'file' not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "Empty filename"}), 400
    try:
        suffix = Path(file.filename).suffix or ".mp3"
        with tempfile.NamedTemporaryFile(suffix=suffix, dir=str(DOWNLOAD_DIR), delete=False) as tmp:
            file.save(tmp.name)
            audio_path = tmp.name
        text, info = _transcribe_file(audio_path)
        os.unlink(audio_path)
        return jsonify({
            "success": True,
            "text": segments_to_text(text),
            "segments": text,
            "language": info.get("language"),
            "duration": info.get("duration"),
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/transcribe-url", methods=["POST"])
def transcribe_url():
    """Sync URL transcribe (may timeout for long videos on public URLs).

    NOTE: Subject to the same 5/day DAILY_LIMIT as the async endpoint.
    Previously this endpoint was a free bypass — anyone could hammer
    yt-dlp + Whisper without consuming their daily quota. Fixed to call
    check_and_increment_usage() the same way the async path does.
    Kept the endpoint for legitimate CLI/test use, but no longer an
    abuse vector.
    """
    cleanup_jobs()

    # Usage limit — same DAILY_LIMIT check as the async endpoint.
    # Without this, this route was an unlimited bypass (yt-dlp + Whisper
    # compute is the most expensive part of the system).
    user = auth.current_user()
    google_id = user["google_id"] if user else None
    ip = get_client_ip()
    allowed, usage = check_and_increment_usage(ip, google_id)
    if not allowed:
        return jsonify({
            "error": f"Daily limit reached ({DAILY_LIMIT} transcriptions per day). Resets at UTC midnight. Upgrade to Pro for unlimited.",
            "code": "daily_limit",
            "usage": usage,
        }), 429

    data = request.get_json() or {}
    url = data.get("url", "").strip()
    if not url:
        return jsonify({"error": "Missing url"}), 400
    audio_path = None
    try:
        audio_path, title = _download_audio_ytdlp(url)
        segments, info = _transcribe_file(audio_path)
        return jsonify({
            "success": True,
            "url": url,
            "title": title,
            "text": segments_to_text(segments),
            "segments": segments,
            "language": info.get("language"),
            "duration": info.get("duration"),
            "usage": usage,
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        if audio_path and os.path.exists(audio_path):
            try:
                os.unlink(audio_path)
            except OSError:
                pass


# ---------- Helpers ----------
def _download_audio_ytdlp(url: str) -> tuple[str, str]:
    with tempfile.NamedTemporaryFile(
        suffix=".tmp", dir=str(DOWNLOAD_DIR), delete=False
    ) as tmp:
        out_template = tmp.name.replace(".tmp", ".%(ext)s")
    os.unlink(out_template.replace(".%(ext)s", ".tmp"))

    cmd = [
        YT_DLP,
        "-x", "--audio-format", "mp3", "--audio-quality", "128K",
        "-o", out_template,
        "--no-playlist", "--max-filesize", "50m",
        "--socket-timeout", "30",
        "--remote-components", "ejs:github",
    ]
    if PROXY:
        cmd.extend(["--proxy", PROXY])
    cmd.append(url)

    result = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    if result.returncode != 0:
        for f in DOWNLOAD_DIR.glob(f"{Path(out_template).stem}*"):
            f.unlink()
        raise RuntimeError(f"yt-dlp failed: {result.stderr[:500]}")

    actual_files = list(DOWNLOAD_DIR.glob(f"{Path(out_template).stem}*"))
    if not actual_files:
        raise RuntimeError("yt-dlp produced no output file")
    return str(actual_files[0]), "Downloaded audio"


def _transcribe_file(audio_path: str) -> tuple[list, dict]:
    """Run Whisper. Returns (segments, info)."""
    model = get_whisper()
    segments, info = model.transcribe(audio_path, beam_size=5)
    seg_list = []
    for seg in segments:
        seg_list.append({
            "start": round(seg.start, 1),
            "end": round(seg.end, 1),
            "text": seg.text.strip(),
        })
    return seg_list, {
        "language": info.language,
        "duration": info.duration,
    }


def segments_to_text(segments: list) -> str:
    """Join segments into readable paragraphs (newline after >1s gaps)."""
    lines = []
    for i, seg in enumerate(segments):
        ts = f"[{format_time(seg['start'])}]"
        text = seg["text"]
        # Add blank line between segments that have a >1.5s gap
        if i > 0 and seg["start"] - segments[i-1]["end"] > 1.5:
            lines.append("")
        lines.append(f"{ts} {text}")
    return "\n".join(lines)


def segments_to_srt(segments: list) -> str:
    """Convert segments to SRT subtitle format."""
    lines = []
    for i, seg in enumerate(segments, 1):
        lines.append(str(i))
        lines.append(f"{format_srt_time(seg['start'])} --> {format_srt_time(seg['end'])}")
        lines.append(seg["text"])
        lines.append("")
    return "\n".join(lines)


def segments_to_vtt(segments: list) -> str:
    """Convert segments to WebVTT (W3C HTML5 video standard) format.

    Differences from SRT:
    - Required `WEBVTT` header line at the top
    - Milliseconds separated by '.' instead of ','
    - Cue identifier line (the number) is optional in VTT, kept for parity with SRT output
    """
    lines = ["WEBVTT", ""]
    for i, seg in enumerate(segments, 1):
        lines.append(str(i))
        lines.append(f"{format_vtt_time(seg['start'])} --> {format_vtt_time(seg['end'])}")
        lines.append(seg["text"])
        lines.append("")
    return "\n".join(lines)


def segments_to_docx(segments: list, source_url: str = None, source_filename: str = None,
                     language: str = None, duration_s: float = None) -> bytes:
    """Build a Word .docx (Office Open XML) from transcript segments.

    Layout chosen for the "student / researcher" use case:
    - H1 title, italic metadata block (source, date, language, duration)
    - One paragraph per segment — preserves natural pause structure for
      quoting / skim-reading / copying into notes
    - Returns bytes (binary); caller sets the right MIME type.
    """
    from docx import Document
    from docx.shared import Pt
    from datetime import datetime, timezone
    import io

    doc = Document()

    # Title
    doc.add_heading("Video Transcription", level=1)

    # Italic metadata block
    meta_lines = []
    if source_url:
        meta_lines.append(f"Source: {source_url}")
    elif source_filename:
        meta_lines.append(f"File: {source_filename}")
    else:
        meta_lines.append("Source: ClipScriber transcription")
    meta_lines.append(f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}")
    if language:
        meta_lines.append(f"Language: {language}")
    if duration_s is not None:
        m, s = divmod(int(duration_s), 60)
        meta_lines.append(f"Duration: {m}:{s:02d}")
    meta_lines.append(f"Segments: {len(segments)}")
    for line in meta_lines:
        p = doc.add_paragraph()
        run = p.add_run(line)
        run.italic = True
        run.font.size = Pt(9)

    # Blank line
    doc.add_paragraph()

    # Body — one paragraph per segment
    for seg in segments:
        doc.add_paragraph(seg["text"])

    # Serialize to bytes
    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    return buf.read()


def format_time(seconds: float) -> str:
    """1:23"""
    m = int(seconds // 60)
    s = int(seconds % 60)
    return f"{m}:{s:02d}"


def format_srt_time(seconds: float) -> str:
    """00:01:23,456"""
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    ms = int((seconds * 1000) % 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def format_vtt_time(seconds: float) -> str:
    """00:01:23.456 — same as SRT but with '.' ms separator (WebVTT spec)."""
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    ms = int((seconds * 1000) % 1000)
    return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"


def _ytdlp_version() -> str:
    try:
        result = subprocess.run([YT_DLP, "--version"], capture_output=True, text=True, timeout=5)
        return result.stdout.strip()
    except Exception:
        return "unknown"


# ---------- AI features (MiniMax-M3) ----------
@app.route("/api/ai/chapters", methods=["POST"])
def ai_chapters():
    """Generate AI chapters from transcript text.

    Body: {"transcript": "..."}  or  {"job_id": "abc123"}
    """
    if not ai.is_configured():
        return jsonify({"error": "AI features not configured"}), 503

    data = request.get_json(silent=True) or {}
    transcript = data.get("transcript", "")

    if not transcript:
        # Try getting from a completed job
        job_id = data.get("job_id", "")
        if job_id and job_id in JOBS and JOBS[job_id]["status"] == "done":
            transcript = JOBS[job_id]["result"].get("text", "")
    if not transcript:
        return jsonify({"error": "Missing transcript or job_id"}), 400

    # Pro/team entitlement check
    blocked = _check_ai_feature("chapters", "Chapters")
    if blocked:
        return blocked

    try:
        chapters = ai.generate_chapters(transcript)
        return jsonify({"success": True, **chapters})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/ai/mindmap", methods=["POST"])
def ai_mindmap():
    """Generate a mind map from transcript text.

    Body: {"transcript": "..."}  or  {"job_id": "abc123"}
    """
    if not ai.is_configured():
        return jsonify({"error": "AI features not configured"}), 503

    data = request.get_json(silent=True) or {}
    transcript = data.get("transcript", "")

    if not transcript:
        job_id = data.get("job_id", "")
        if job_id and job_id in JOBS and JOBS[job_id]["status"] == "done":
            transcript = JOBS[job_id]["result"].get("text", "")
    if not transcript:
        return jsonify({"error": "Missing transcript or job_id"}), 400

    # Pro/team entitlement check
    blocked = _check_ai_feature("mindmap", "Mind Map")
    if blocked:
        return blocked

    try:
        mindmap = ai.generate_mindmap(transcript)
        return jsonify({"success": True, **mindmap})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/ai/qa", methods=["POST"])
def ai_qa():
    """Answer a question about a video transcript.

    Body: {"transcript": "...", "question": "..."}  or  {"job_id": "abc123", "question": "..."}
    """
    if not ai.is_configured():
        return jsonify({"error": "AI features not configured"}), 503

    data = request.get_json(silent=True) or {}
    transcript = data.get("transcript", "")
    question = data.get("question", "").strip()

    if not transcript:
        job_id = data.get("job_id", "")
        if job_id and job_id in JOBS and JOBS[job_id]["status"] == "done":
            transcript = JOBS[job_id]["result"].get("text", "")
    if not transcript:
        return jsonify({"error": "Missing transcript or job_id"}), 400
    if not question:
        return jsonify({"error": "Missing question"}), 400

    # Pro/team entitlement check
    blocked = _check_ai_feature("qa", "Smart Q&A")
    if blocked:
        return blocked

    try:
        result = ai.ask_question(transcript, question)
        return jsonify({"success": True, **result})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8787, debug=False)
