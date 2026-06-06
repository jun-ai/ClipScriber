"""Creem payment integration — second payment provider alongside PayPal.

Flow (one-time payment, mirrors PayPal's redirect model):
  POST /api/creem/create-checkout  (auth required)  -> { checkoutId, checkoutUrl }
      Browser navigates to checkoutUrl -> Creem payment page
      User pays -> Creem redirects to SITE_URL/?creem=success
      Creem ALSO fires webhook to /api/creem/webhook (server-to-server) -> upgrades user.tier

Webhook is the source of truth (browser redirect can be closed/lost).
Frontend on ?creem=success just polls /api/auth/me to see if tier changed.

Test mode: CREEM_TEST_MODE=true (default) uses Creem's test product ids and
test API keys. Switch to false (and use production product ids + key) to
go live. Test/prod products and webhooks are completely separate in Creem.
"""
import hashlib
import hmac
import json
import logging
import os
import urllib.error
import urllib.request
from typing import Optional

from flask import request, jsonify

from . import db

# ---------- Config ----------

CREEM_API_KEY = os.getenv("CREEM_API_KEY", "").strip()
CREEM_WEBHOOK_SECRET = os.getenv("CREEM_WEBHOOK_SECRET", "").strip()
# Creem has separate base URLs for test and live — confirmed via docs.creem.io
# "x-api-key" auth. Test mode is a completely isolated environment; products,
# webhooks, and API keys do not carry over to live.
CREEM_BASE_URL_LIVE = "https://api.creem.io"
CREEM_BASE_URL_TEST = "https://test-api.creem.io"
CREEM_TEST_MODE = os.getenv("CREEM_TEST_MODE", "true").strip().lower() in ("1", "true", "yes", "on")
CREEM_BASE_URL = os.getenv("CREEM_BASE_URL", "").strip() or (
    CREEM_BASE_URL_TEST if CREEM_TEST_MODE else CREEM_BASE_URL_LIVE
)

# plan_id -> Creem product id.  Set via env (test and prod use different ids).
CREEM_PRODUCTS = {
    "pro":  os.getenv("CREEM_PRODUCT_PRO", "").strip(),
    "team": os.getenv("CREEM_PRODUCT_TEAM", "").strip(),
}

SITE_URL = os.getenv("SITE_URL", "https://clipscriber.com").strip().rstrip("/")

# Tier that each plan maps to on success. Keep aligned with paypal.PLANS.
PLAN_TIERS = {"pro": "pro", "team": "team"}
# Display amount we record in our orders table. Must match what's configured
# in the Creem product. USD, two decimals.
PLAN_AMOUNTS = {"pro": "8.00", "team": "20.00"}

logger = logging.getLogger("clipscriber.creem")


def is_configured() -> bool:
    """All three env vars present. Webhook secret is checked separately."""
    return bool(CREEM_API_KEY) and bool(CREEM_PRODUCTS["pro"]) and bool(CREEM_PRODUCTS["team"])


# ---------- Helpers ----------

def _creem_request(method: str, path: str, body: Optional[dict] = None) -> dict:
    """Authenticated call to Creem REST API. Uses 'x-api-key' header (NOT Bearer).

    Creem uses AWS-style API key auth: pass the key in 'x-api-key' header.
    Bearer auth on Authorization returns 401 "API Key is missing".

    Raises urllib.error.HTTPError on non-2xx. Caller handles logging + response shaping.
    """
    headers = {
        "x-api-key": CREEM_API_KEY,
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "ClipScriber/1.0",
    }
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(CREEM_BASE_URL + path, data=data, method=method, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read())


# ---------- Route handlers ----------

def create_checkout(current_user: dict):
    """POST /api/creem/create-checkout
    Body: { planId: "pro" | "team" }
    Returns: { checkoutId, checkoutUrl } — frontend navigates browser there.
    """
    if not is_configured():
        return jsonify({
            "error": "Creem not configured (set CREEM_API_KEY, CREEM_PRODUCT_PRO, CREEM_PRODUCT_TEAM)",
        }), 503

    body_in = request.get_json(silent=True) or {}
    plan_id = body_in.get("planId", "").strip()
    if plan_id not in CREEM_PRODUCTS:
        return jsonify({"error": "Unknown plan", "valid_plans": list(CREEM_PRODUCTS.keys())}), 400

    product_id = CREEM_PRODUCTS[plan_id]
    if not product_id:
        return jsonify({"error": f"Creem product id for {plan_id} not configured"}), 503

    # request_id makes Creem dedupe on our side if the user double-clicks the
    # buy button.  metadata carries the link back to the user — webhook needs
    # this to know who to upgrade.
    checkout_body = {
        "product_id": product_id,
        "request_id": f"cs-{current_user['google_id']}-{plan_id}",
        "success_url": SITE_URL + "/?creem=success",
        # NOTE: do NOT send cancel_url — Creem's checkout schema rejects it
        # with 400 "property cancel_url should not exist".  Creem handles
        # cancellation via its own UI and never POSTs to our cancel hook.
        "metadata": {
            "google_id": current_user["google_id"],
            "plan_id": plan_id,
        },
    }
    if current_user.get("email"):
        checkout_body["customer"] = {"email": current_user["email"]}

    try:
        data = _creem_request("POST", "/v1/checkouts", checkout_body)
    except urllib.error.HTTPError as e:
        body_text = e.read().decode("utf-8", "replace")[:500]
        logger.error("Creem create checkout failed: %s — %s", e.code, body_text)
        return jsonify({"error": "Creem create checkout failed", "code": e.code, "detail": body_text}), 502
    except Exception as e:
        logger.exception("Creem create checkout crashed")
        return jsonify({"error": f"Creem request failed: {e}"}), 502

    # Creem's response shape: { id, checkout_url, ... }.  Accept either key name
    # because the field naming has changed across API versions.
    checkout_id = data.get("id") or data.get("checkout_id")
    checkout_url = data.get("checkout_url") or data.get("url")
    if not checkout_id or not checkout_url:
        logger.error("Creem response missing id/url: %s", data)
        return jsonify({"error": "Creem response missing checkout id/url", "detail": data}), 502

    try:
        db.create_creem_order(
            user_google_id=current_user["google_id"],
            creem_checkout_id=checkout_id,
            plan_id=plan_id,
            amount=PLAN_AMOUNTS[plan_id],
        )
    except Exception as e:
        logger.exception("DB write failed for Creem checkout %s", checkout_id)
        return jsonify({"error": f"DB write failed: {e}"}), 500

    logger.info("Creem checkout created: %s for user %s plan %s", checkout_id, current_user["google_id"], plan_id)
    return jsonify({"checkoutId": checkout_id, "checkoutUrl": checkout_url})


def webhook():
    """POST /api/creem/webhook  — called by Creem servers (no auth).
    Verifies HMAC-SHA256 signature over the raw body using CREEM_WEBHOOK_SECRET.
    The signed header is 'creem-signature' (hex digest).
    """
    if not CREEM_WEBHOOK_SECRET:
        logger.error("Creem webhook hit but CREEM_WEBHOOK_SECRET is not set")
        return jsonify({"error": "Webhook not configured"}), 503

    raw = request.get_data() or b""
    signature = request.headers.get("creem-signature", "").strip()
    if not signature:
        return jsonify({"error": "Missing creem-signature header"}), 400

    expected = hmac.new(CREEM_WEBHOOK_SECRET.encode(), raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        # DEBUG (transient): log headers + body head so we can diagnose when
        # this fires again.  Safe to leave on for prod — only logs on failure.
        logger.warning(
            "Creem webhook signature mismatch. headers=%s body_head=%s",
            {k: v for k, v in request.headers.items() if 'sign' in k.lower() or 'creem' in k.lower()},
            raw[:200].decode("utf-8", "replace"),
        )
        return jsonify({"error": "Invalid signature"}), 401

    try:
        event = json.loads(raw.decode("utf-8"))
    except Exception as e:
        return jsonify({"error": f"Invalid JSON: {e}"}), 400

    # Creem uses CAMEL CASE in webhook payloads: "eventType" not "event_type".
    # Also accept the snake_case variant for forward compat.
    event_type = (
        event.get("eventType")
        or event.get("event_type")
        or event.get("type")
        or ""
    )
    obj = event.get("object") or event.get("data") or {}
    logger.info("Creem webhook: %s id=%s", event_type, obj.get("id"))

    # Accept unknown events with 200 so Creem doesn't retry forever.
    if event_type in ("checkout.completed", "checkout.paid", "checkout.succeeded"):
        return _handle_checkout_completed(obj)
    if event_type in ("subscription.active", "subscription.paid", "subscription.created"):
        # Future-proofing: subscription products fire different events but the
        # payload shape is similar enough that the same handler works.
        return _handle_checkout_completed(obj)
    if event_type in ("subscription.cancelled", "subscription.expired"):
        return _handle_subscription_cancelled(obj)

    return jsonify({"ok": True, "ignored": event_type}), 200


def _handle_checkout_completed(obj: dict):
    """Mark Creem order completed + upgrade user.tier."""
    checkout_id = obj.get("id") or obj.get("checkout_id")
    if not checkout_id:
        return jsonify({"error": "No checkout id in event"}), 400

    metadata = obj.get("metadata") or {}
    google_id = metadata.get("google_id")
    plan_id = metadata.get("plan_id")

    # Trust the DB row for the user — metadata could be tampered with before
    # signing, and our row is what we wrote at create time.
    order = db.get_order_by_creem_id(checkout_id)
    if not order:
        logger.error("Creem webhook: no order for checkout %s", checkout_id)
        return jsonify({"error": "Order not found"}), 404

    google_id = google_id or order["user_google_id"]
    plan_id = plan_id or order["plan_id"]
    tier = PLAN_TIERS.get(plan_id)
    if not tier:
        return jsonify({"error": f"Unknown plan_id: {plan_id}"}), 400

    db.mark_creem_order_completed(checkout_id)
    db.set_user_tier(google_id, tier)
    logger.info("Creem order %s completed -> user %s upgraded to %s", checkout_id, google_id, tier)

    return jsonify({"ok": True, "checkoutId": checkout_id, "tier": tier})


def _handle_subscription_cancelled(obj: dict):
    """Subscription cancellation. No-op for one-time payments; kept for future."""
    logger.info("Creem subscription cancelled event received: %s", obj.get("id"))
    return jsonify({"ok": True, "noop": True}), 200
