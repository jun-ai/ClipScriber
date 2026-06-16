"""Google OAuth + signed session cookie.

Flow:
  GET /api/auth/login     -> 302 to Google
  GET /api/auth/callback  -> exchange code, fetch profile, upsert user, set session cookie
  GET /api/auth/me        -> return current user (JSON)
  POST /api/auth/logout   -> clear session cookie

Session is a HMAC-signed cookie carrying {sub, iat}. No server-side state.
"""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time
import urllib.parse
import urllib.request

from flask import request, jsonify, redirect, make_response

from . import db
from . import notifier as email_mod

# ---------- Config ----------

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
FLASK_SECRET_KEY = (
    os.getenv("FLASK_SECRET_KEY", "").strip().encode()
    or b"dev-only-do-not-use-in-prod-" + b"x" * 32
)
SESSION_TTL = 30 * 24 * 3600  # 30 days
COOKIE_NAME = "cs_session"

# Google OAuth endpoints
GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo"


# ---------- Cookie domain helper ----------

def _cookie_domain() -> str | None:
    """Return the parent-domain for session cookies, or None for exact-host.

    For local dev (localhost/127.0.0.1, or malformed SITE_URL), returns None
    so curl/localhost browsers accept the cookie.
    """
    site_url = os.getenv("SITE_URL", "https://clipscriber.com").rstrip("/")
    if "localhost" in site_url or "127.0.0.1" in site_url:
        return None
    parts = site_url.split("//", 1)
    if len(parts) < 2 or "." not in parts[1]:
        return None
    return "." + parts[1]


def _is_local() -> bool:
    return _cookie_domain() is None


# DEV_AUTH dev-only Google bypass. Refused unless BOTH:
#   1. DEV_AUTH env var is truthy (1/true/yes/on)
#   2. SITE_URL is localhost — production is refused even if env leaks
DEV_AUTH_ENABLED = (
    os.getenv("DEV_AUTH", "").strip().lower() in ("1", "true", "yes", "on")
    and _is_local()
)


# ---------- Session token (signed cookie) ----------

def _b64url_encode(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).decode().rstrip("=")


def _b64url_decode(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def make_session_token(google_id: str) -> str:
    payload = {"sub": google_id, "iat": int(time.time())}
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode())
    sig = hmac.new(FLASK_SECRET_KEY, payload_b64.encode(), hashlib.sha256).hexdigest()
    return f"{payload_b64}.{sig}"


def verify_session_token(token: str) -> str | None:
    """Return google_id if valid, else None."""
    if not token or "." not in token:
        return None
    payload_b64, sig = token.rsplit(".", 1)
    expected = hmac.new(FLASK_SECRET_KEY, payload_b64.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        return None
    try:
        data = json.loads(_b64url_decode(payload_b64).decode())
        if time.time() - data.get("iat", 0) > SESSION_TTL:
            return None
        return data.get("sub")
    except Exception:
        return None


def current_user() -> dict | None:
    """Read session cookie, return user dict from DB, or None."""
    token = request.cookies.get(COOKIE_NAME, "")
    google_id = verify_session_token(token)
    if not google_id:
        return None
    return db.get_user(google_id)


def current_user_required():
    """Same as current_user() but returns a 401 response if not logged in."""
    user = current_user()
    if not user:
        return None, (jsonify({"error": "Not authenticated", "code": "auth_required"}), 401)
    return user, None


# ---------- Google OAuth helpers ----------

def _redirect_uri() -> str:
    """Where Google sends the user back. Must match an authorized redirect URI in
    the Google Cloud Console. For local dev that's http://localhost:8787/api/auth/callback;
    for production it's https://api.clipscriber.com/api/auth/callback."""
    return request.host_url.rstrip("/") + "/api/auth/callback"


def _post_form(url: str, data: dict) -> dict:
    body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/x-www-form-urlencoded"})
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read())


def _post_json(url: str, body: dict, bearer: str = None) -> dict:
    headers = {"Content-Type": "application/json"}
    if bearer:
        headers["Authorization"] = f"Bearer {bearer}"
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=headers)
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read())


def _get_json(url: str, bearer: str) -> dict:
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {bearer}"})
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read())


# ---------- Route handlers ----------

# Cookie for OAuth CSRF state token. Short-lived (10 min) and gets cleared
# in /callback once consumed.
OAUTH_STATE_COOKIE = "cs_oauth_state"
OAUTH_STATE_TTL = 600  # 10 minutes


def _make_state_token() -> str:
    """Generate a CSRF state token for the OAuth flow.

    Returned value is base64-urlsafe-encoded (no signing needed — random
    32 bytes = 256 bits of entropy, unguessable).
    """
    return _b64url_encode(secrets.token_bytes(32))


def _check_state_token(received: str) -> bool:
    """Constant-time compare against the state token we stored in the cookie."""
    if not received:
        return False
    expected = request.cookies.get(OAUTH_STATE_COOKIE, "")
    if not expected:
        return False
    return hmac.compare_digest(received, expected)


def login():
    """302 to Google OAuth consent screen.

    Includes a `state` parameter to prevent OAuth CSRF / session fixation:
    without it, an attacker could complete their own OAuth flow, capture the
    Google auth code, then trick a victim into clicking
    `https://clipscriber.com/api/auth/callback?code=ATTACKER_CODE`. The
    server would happily set the victim's session cookie to the attacker's
    google_id, and all the victim's transcriptions would land in the
    attacker's account. The state cookie is the standard fix.
    """
    if not GOOGLE_CLIENT_ID:
        return jsonify({"error": "Google OAuth not configured (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)"}), 503
    state = _make_state_token()
    params = {
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": _redirect_uri(),
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "online",
        "prompt": "select_account",
        "state": state,
    }
    resp = make_response(redirect(GOOGLE_AUTH_URL + "?" + urllib.parse.urlencode(params)))
    # Short-lived cookie carrying the state; consumed by /callback.
    resp.set_cookie(
        OAUTH_STATE_COOKIE,
        state,
        max_age=OAUTH_STATE_TTL,
        domain=_cookie_domain(),
        path="/",
        secure=not _is_local(),
        httponly=True,
        samesite="Lax",
    )
    return resp


def callback():
    """Google redirects here with ?code=...&state=... Exchange code, verify
    state matches the cookie we set in /login, then set session."""
    code = request.args.get("code", "").strip()
    state = request.args.get("state", "").strip()
    if not code:
        return jsonify({"error": "Missing code parameter"}), 400
    if not _check_state_token(state):
        # Clear the state cookie so a legitimate retry doesn't get stuck.
        # Don't echo the bad state back — keep error generic so attackers
        # can't probe for timing differences.
        resp = jsonify({"error": "Invalid or missing OAuth state. Please restart sign-in."})
        resp.set_cookie(OAUTH_STATE_COOKIE, "", max_age=0, path="/")
        return resp, 400
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        return jsonify({"error": "Google OAuth not configured"}), 503

    try:
        token_data = _post_form(GOOGLE_TOKEN_URL, {
            "code": code,
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "redirect_uri": _redirect_uri(),
            "grant_type": "authorization_code",
        })
    except Exception as e:
        import logging
        logging.getLogger("clipscriber").exception("OAuth token exchange failed")
        return jsonify({"error": f"Token exchange failed: {e}"}), 502

    access_token = token_data.get("access_token")
    if not access_token:
        import logging
        logging.getLogger("clipscriber").error("No access_token in response: %s", token_data)
        return jsonify({"error": "No access_token in response", "detail": token_data}), 502

    try:
        profile = _get_json(GOOGLE_USERINFO_URL, access_token)
    except Exception as e:
        import logging
        logging.getLogger("clipscriber").exception("OAuth userinfo fetch failed")
        return jsonify({"error": f"Userinfo fetch failed: {e}"}), 502

    google_id = profile.get("id") or profile.get("sub")
    if not google_id:
        return jsonify({"error": "Google profile missing id/sub"}), 502

    # Check if this is a new user (before upsert)
    is_new_user = db.get_user(google_id) is None

    db.upsert_user(
        google_id=google_id,
        email=profile.get("email", ""),
        name=profile.get("name"),
        picture=profile.get("picture"),
    )

    # Notify owner on new user signup
    if is_new_user and email_mod.is_configured():
        try:
            email_mod.notify_new_user(
                user_email=profile.get("email", ""),
                user_name=profile.get("name", ""),
            )
        except Exception:
            pass

    site_url = os.getenv("SITE_URL", "https://clipscriber.com").rstrip("/")
    resp = make_response(redirect(site_url + "/?auth=success"))
    resp.set_cookie(
        COOKIE_NAME,
        make_session_token(google_id),
        max_age=SESSION_TTL,
        domain=_cookie_domain(),
        path="/",
        secure=not _is_local(),
        httponly=True,
        samesite="Lax",
    )
    # Clear the OAuth state cookie — it's single-use.
    resp.set_cookie(OAUTH_STATE_COOKIE, "", max_age=0, path="/")
    return resp


def me():
    """Return the current user (or null) for the frontend."""
    user = current_user()
    if not user:
        return jsonify({"user": None})
    return jsonify({
        "user": {
            "google_id": user["google_id"],
            "email": user["email"],
            "name": user["name"],
            "picture": user["picture"],
            "tier": user["tier"],
            "upgraded_at": user.get("upgraded_at"),
            "last_payment_at": user.get("last_payment_at"),
        }
    })


def logout():
    resp = make_response(jsonify({"ok": True}))
    resp.delete_cookie(COOKIE_NAME, domain=_cookie_domain(), path="/")
    return resp


def dev_login():
    """DEV_AUTH + localhost only. Create a session without going through Google.
    Usage: GET /api/auth/dev-login?google_id=test123&email=t@e.com&name=Test"""
    if not DEV_AUTH_ENABLED:
        return jsonify({"error": "DEV_AUTH not enabled"}), 404
    google_id = request.args.get("google_id", "").strip()
    email = request.args.get("email", f"{google_id}@dev.local").strip()
    name = request.args.get("name", "Dev User").strip()
    tier = request.args.get("tier", "free").strip()
    if not google_id:
        return jsonify({"error": "Missing google_id"}), 400

    db.upsert_user(google_id, email, name)
    if tier in ("pro", "team"):
        db.set_user_tier(google_id, tier)

    resp = make_response(jsonify({"ok": True, "user": db.get_user(google_id)}))
    resp.set_cookie(
        COOKIE_NAME,
        make_session_token(google_id),
        max_age=SESSION_TTL,
        domain=_cookie_domain(),
        path="/",
        secure=not _is_local(),
        httponly=True,
        samesite="Lax",
    )
    return resp
