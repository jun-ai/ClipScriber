"""PayPal Orders v2 API integration.

Three endpoints (create-order + capture-order require auth, webhook does not):
  POST /api/paypal/create-order   -> { planId } -> { orderId, approveUrl }
  POST /api/paypal/capture-order  -> { orderId } -> { success, tier } + set user.tier
  POST /api/paypal/webhook        <- public, signature-verified
                                     handles PAYMENT.CAPTURE.COMPLETED as a
                                     safety net for capture-order failures

Uses redirect-based checkout (no JS SDK). Browser goes to PayPal, approves,
returns to site, we capture and update the user.

Webhook is the SOURCE OF TRUTH for "did payment actually happen". The
capture-order endpoint is the fast-path UX; the webhook covers the
"user closed the tab between approve and capture" case (PayPal auto-captures
on approve for one-time payments, but if our capture-order call fails,
the user is left without an upgrade — the webhook fixes that).
"""
import base64
import json
import logging
import os
import ssl
import urllib.parse
import urllib.request
from urllib.error import HTTPError, URLError

from flask import request, jsonify

from . import db

logger = logging.getLogger("clipscriber.paypal")

# ---------- Config ----------

PAYPAL_CLIENT_ID = os.getenv("PAYPAL_CLIENT_ID", "").strip()
PAYPAL_SECRET = os.getenv("PAYPAL_SECRET", "").strip()
PAYPAL_BASE_URL = os.getenv("PAYPAL_BASE_URL", "https://api-m.sandbox.paypal.com").strip()
PAYPAL_WEBHOOK_ID = os.getenv("PAYPAL_WEBHOOK_ID", "").strip()
SITE_URL = os.getenv("SITE_URL", "https://clipscriber.com").strip().rstrip("/")

PLANS = {
    "pro":  {"name": "Pro",  "amount": "8.00",  "tier": "pro"},
    "team": {"name": "Team", "amount": "20.00", "tier": "team"},
}


# ---------- Helpers ----------

def _paypal_request(method: str, path: str, body: dict = None) -> dict:
    """Make an authenticated request to PayPal. Gets a fresh access token each call
    (simple, fine for low-traffic MVP)."""
    # Get access token (Basic auth)
    import base64
    creds = base64.b64encode(f"{PAYPAL_CLIENT_ID}:{PAYPAL_SECRET}".encode()).decode()
    tok_req = urllib.request.Request(
        PAYPAL_BASE_URL + "/v1/oauth2/token",
        data=b"grant_type=client_credentials",
        headers={
            "Authorization": "Basic " + creds,
            "Content-Type": "application/x-www-form-urlencoded",
        },
    )
    with urllib.request.urlopen(tok_req, timeout=10) as r:
        token = json.loads(r.read())["access_token"]

    # Make the actual request
    headers = {
        "Authorization": "Bearer " + token,
        "Content-Type": "application/json",
    }
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(PAYPAL_BASE_URL + path, data=data, method=method, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read())


# ---------- Route handlers ----------

def create_order(current_user: dict):
    """Kick off a PayPal checkout. Requires auth."""
    if not PAYPAL_CLIENT_ID or not PAYPAL_SECRET:
        return jsonify({"error": "PayPal not configured"}), 503

    body = request.get_json(silent=True) or {}
    plan_id = body.get("planId", "").strip()
    plan = PLANS.get(plan_id)
    if not plan:
        return jsonify({"error": "Unknown plan", "valid_plans": list(PLANS.keys())}), 400

    order_body = {
        "intent": "CAPTURE",
        "purchase_units": [{
            "amount": {
                "currency_code": "USD",
                "value": plan["amount"],
            },
            "description": f"ClipScriber {plan['name']} plan",
            "custom_id": f"{current_user['google_id']}:{plan_id}",
        }],
        "application_context": {
            "brand_name": "ClipScriber",
            "return_url": SITE_URL + "/?paypal=success",
            "cancel_url": SITE_URL + "/?paypal=cancel",
            "shipping_preference": "NO_SHIPPING",
            "user_action": "PAY_NOW",
        },
    }

    try:
        data = _paypal_request("POST", "/v2/checkout/orders", order_body)
    except urllib.error.HTTPError as e:
        return jsonify({"error": "PayPal create order failed", "detail": e.read().decode()[:500]}), 502
    except Exception as e:
        return jsonify({"error": f"PayPal request failed: {e}"}), 502

    order_id = data.get("id")
    if not order_id:
        return jsonify({"error": "PayPal did not return an order id", "detail": data}), 502

    # Save pending order (so capture-order can look up the user)
    try:
        db.create_order(
            user_google_id=current_user["google_id"],
            paypal_order_id=order_id,
            plan_id=plan_id,
            amount=plan["amount"],
        )
    except Exception as e:
        return jsonify({"error": f"DB write failed: {e}"}), 500

    approve_url = next((l.get("href") for l in data.get("links", []) if l.get("rel") == "approve"), None)
    if not approve_url:
        return jsonify({"error": "PayPal did not return an approve URL"}), 502

    return jsonify({"orderId": order_id, "approveUrl": approve_url})


def capture_order(current_user: dict):
    """Finalize a PayPal payment after the user returns from PayPal."""
    body = request.get_json(silent=True) or {}
    order_id = body.get("orderId", "").strip()
    if not order_id:
        return jsonify({"error": "Missing orderId"}), 400

    order = db.get_order_by_paypal_id(order_id)
    if not order:
        return jsonify({"error": "Order not found"}), 404
    if order["user_google_id"] != current_user["google_id"]:
        return jsonify({"error": "Order belongs to a different user"}), 403

    try:
        data = _paypal_request("POST", f"/v2/checkout/orders/{order_id}/capture", {})
    except urllib.error.HTTPError as e:
        return jsonify({"error": "PayPal capture failed", "detail": e.read().decode()[:500]}), 502
    except Exception as e:
        return jsonify({"error": f"PayPal request failed: {e}"}), 502

    if data.get("status") != "COMPLETED":
        return jsonify({"error": "Payment not completed", "paypal_status": data.get("status")}), 400

    # Update DB
    plan = PLANS.get(order["plan_id"])
    if not plan:
        return jsonify({"error": f"Unknown plan_id in order: {order['plan_id']}"}), 500

    db.mark_order_completed(order_id)
    db.set_user_tier(current_user["google_id"], plan["tier"])

    return jsonify({
        "success": True,
        "tier": plan["tier"],
        "orderId": order_id,
        "amount": order["amount"],
    })


def list_orders(current_user: dict):
    """List this user's order history."""
    orders = db.list_user_orders(current_user["google_id"])
    return jsonify({"orders": orders})


# ---------- Webhook (PAYMENT.CAPTURE.COMPLETED) ----------

def _verify_webhook_signature(raw_body: bytes) -> bool:
    """Verify the PayPal webhook signature via PayPal's own verification API.

    PayPal uses asymmetric verification (unlike Creem/LS HMAC). The flow:
      1. Read transmission headers (PAYPAL-TRANSMISSION-SIG/ID/TIME/CERT-URL/AUTH-ALGO)
      2. POST them + the raw event body to /v1/notifications/verify-webhook-signature
      3. PayPal returns {"verification_status": "SUCCESS"} or "FAILURE"

    Required env: PAYPAL_WEBHOOK_ID (the webhook ID assigned by PayPal when
    you registered the webhook in the dashboard).

    CRITICAL — the `webhook_event` field of the verify request MUST be the
    original PayPal-sent POST body bytes embedded as a nested JSON object.
    We can't pass `json.dumps(parsed_event)` because Python's serializer
    re-orders keys / re-formats numbers, breaking PayPal's CRC32 hash. We
    can't pass it as a string either — the body becomes MALFORMED_REQUEST_JSON
    (the schema wants a nested object). Only manual JSON construction works:
    build the request body as bytes, splicing `raw_body` directly into the
    `webhook_event` slot so the field's value is the exact same JSON object
    PayPal originally signed.
    """
    if not PAYPAL_WEBHOOK_ID:
        logger.error("PayPal webhook hit but PAYPAL_WEBHOOK_ID is not set")
        return False

    transmission_id  = request.headers.get("PAYPAL-TRANSMISSION-ID", "").strip()
    transmission_time = request.headers.get("PAYPAL-TRANSMISSION-TIME", "").strip()
    cert_url         = request.headers.get("PAYPAL-CERT-URL", "").strip()
    auth_algo        = request.headers.get("PAYPAL-AUTH-ALGO", "").strip()
    transmission_sig = request.headers.get("PAYPAL-TRANSMISSION-SIG", "").strip()

    if not all([transmission_id, transmission_time, cert_url, auth_algo, transmission_sig]):
        logger.warning(
            "PayPal webhook: missing transmission headers. headers=%s",
            {k: v for k, v in request.headers.items() if k.upper().startswith("PAYPAL-")},
        )
        return False

    # Manually construct verify body: `webhook_event` is raw_body bytes,
    # spliced as a nested JSON object. Top-level fields are JSON-escaped
    # strings with compact separators (no whitespace).
    verify_body_bytes = (
        b'{"auth_algo":'        + json.dumps(auth_algo,        separators=(",", ":")).encode() +
        b',"cert_url":'         + json.dumps(cert_url,         separators=(",", ":")).encode() +
        b',"transmission_id":'  + json.dumps(transmission_id,  separators=(",", ":")).encode() +
        b',"transmission_sig":' + json.dumps(transmission_sig, separators=(",", ":")).encode() +
        b',"transmission_time":' + json.dumps(transmission_time, separators=(",", ":")).encode() +
        b',"webhook_event":'    + raw_body +
        b',"webhook_id":'       + json.dumps(PAYPAL_WEBHOOK_ID, separators=(",", ":")).encode() +
        b'}'
    )

    # Get a fresh OAuth2 access token (inline so we can send raw verify body)
    creds_b = base64.b64encode(f"{PAYPAL_CLIENT_ID}:{PAYPAL_SECRET}".encode()).decode()
    tok_req = urllib.request.Request(
        PAYPAL_BASE_URL + "/v1/oauth2/token",
        data=b"grant_type=client_credentials",
        headers={"Authorization": "Basic " + creds_b, "Content-Type": "application/x-www-form-urlencoded"},
    )
    try:
        with urllib.request.urlopen(tok_req, timeout=10, context=ssl.create_default_context()) as r:
            tok = json.loads(r.read())["access_token"]
    except (URLError, HTTPError, Exception) as e:
        logger.warning("PayPal webhook verify token fetch failed: %s", e)
        return False

    verify_req = urllib.request.Request(
        PAYPAL_BASE_URL + "/v1/notifications/verify-webhook-signature",
        data=verify_body_bytes,
        headers={
            "Authorization": "Bearer " + tok,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(verify_req, timeout=15, context=ssl.create_default_context()) as r:
            result = json.loads(r.read())
    except HTTPError as e:
        body = e.read().decode("utf-8", "replace")[:500]
        logger.warning("PayPal webhook verify HTTP error %s: %s", e.code, body)
        return False
    except (URLError, Exception) as e:
        logger.warning("PayPal webhook verify request failed: %s", e)
        return False

    status = (result or {}).get("verification_status", "")
    if status != "SUCCESS":
        logger.warning("PayPal webhook verify status=%s (expected SUCCESS)", status)
        return False
    return True


def webhook():
    """POST /api/paypal/webhook - called by PayPal servers (no auth).

    Source of truth for "payment captured". Triggered when our /capture-order
    succeeds AND as a fallback if it fails (browser closed, network error).

    Mirrors LS webhook (lemonsqueezy.py) and Creem webhook (creem.py). All three
    share pitfall #4 from references/lemonsqueezy-integration-pitfalls.md: the
    id sent in the webhook is NOT the id you stored at create-order. We
    match by custom_id ("google_id:plan_id") which we set at create-order
    and is echoed back here.
    """
    raw = request.get_data() or b""

    if not _verify_webhook_signature(raw):
        return jsonify({"error": "Invalid signature"}), 401

    try:
        event = json.loads(raw.decode("utf-8"))
    except Exception as e:
        return jsonify({"error": f"Invalid JSON: {e}"}), 400

    # Log raw payload structure for the first few weeks — JSON is verbose
    # and one line saves hours of "which field was it" googling.
    logger.info("PayPal webhook RAW: %s", json.dumps(event)[:2000])

    event_type = event.get("event_type", "")
    logger.info("PayPal webhook: event_type=%s", event_type)

    if event_type == "PAYMENT.CAPTURE.COMPLETED":
        return _handle_capture_completed(event)

    # All other events (CHECKOUT.ORDER.APPROVED, PAYMENT.CAPTURE.DENIED,
    # PAYMENT.CAPTURE.REFUNDED, etc) — 200 OK so PayPal doesn't retry.
    return jsonify({"ok": True, "ignored": event_type}), 200


def _handle_capture_completed(event):
    """Mark PayPal order completed + upgrade user.tier.

    Matching strategy (two-tier, mirroring LS):
      1. Try `resource.supplementary_data.related_ids.order_id` (most precise)
      2. Fallback: parse `resource.custom_id` = "{google_id}:{plan_id}"
         and find the most recent pending PayPal order for that user

    Idempotency: if the order is already 'completed' (capture-order ran
    first and marked it), we return 200 OK without re-upgrading — this
    prevents `last_payment_at` from drifting forward on every webhook retry.
    """
    resource = event.get("resource") or {}

    status = resource.get("status", "")
    if status != "COMPLETED":
        logger.info("PayPal webhook: status=%s (not COMPLETED), ignoring", status)
        return jsonify({"ok": True, "ignored": f"status={status}"}), 200

    custom_id = (resource.get("custom_id") or "").strip()
    if not custom_id:
        logger.error("PayPal webhook: missing resource.custom_id")
        return jsonify({"error": "Missing custom_id"}), 400

    # Parse "google_id:plan_id"
    if ":" not in custom_id:
        logger.error("PayPal webhook: bad custom_id format: %r", custom_id)
        return jsonify({"error": "Bad custom_id format"}), 400
    google_id, plan_id = custom_id.split(":", 1)

    # Tier 1: match by order_id from supplementary_data
    related = (resource.get("supplementary_data") or {}).get("related_ids") or {}
    order_id = (related.get("order_id") or "").strip()
    order = db.get_order_by_paypal_id(order_id) if order_id else None

    # Tier 2: fallback by google_id + plan_id
    if not order:
        logger.info("PayPal webhook: order_id=%r not found, falling back to custom_id match", order_id)
        order = db.find_pending_paypal_order(google_id, plan_id)

    if not order:
        logger.warning(
            "PayPal webhook: no matching order (custom_id=%s, order_id=%s). "
            "Order may have been deleted; skipping tier upgrade.",
            custom_id, order_id,
        )
        return jsonify({"ok": True, "warning": "no matching order", "custom_id": custom_id}), 200

    if order["status"] == "completed":
        logger.info(
            "PayPal webhook: order id=%s already completed (idempotent no-op)",
            order["id"],
        )
        return jsonify({"ok": True, "noop": True, "order_id": order["paypal_order_id"]})

    plan = PLANS.get(plan_id)
    if not plan:
        logger.error("PayPal webhook: unknown plan_id=%s for order id=%s", plan_id, order["id"])
        return jsonify({"error": f"Unknown plan_id: {plan_id}"}), 400

    db.mark_order_completed(order["paypal_order_id"])
    db.set_user_tier(google_id, plan["tier"])
    logger.info(
        "PayPal capture %s (our row %s) completed -> user %s upgraded to %s",
        order["paypal_order_id"], order["id"], google_id, plan["tier"],
    )

    return jsonify({
        "ok": True,
        "orderId": order["paypal_order_id"],
        "tier": plan["tier"],
    })
