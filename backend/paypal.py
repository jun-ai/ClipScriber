"""PayPal Orders v2 API integration.

Two endpoints (both require auth):
  POST /api/paypal/create-order  -> { planId } -> { orderId, approveUrl }
  POST /api/paypal/capture-order -> { orderId } -> { success, tier } + set user.tier

Uses redirect-based checkout (no JS SDK). Browser goes to PayPal, approves,
returns to site, we capture and update the user.
"""
import json
import os
import urllib.parse
import urllib.request

from flask import request, jsonify

from . import db

# ---------- Config ----------

PAYPAL_CLIENT_ID = os.getenv("PAYPAL_CLIENT_ID", "").strip()
PAYPAL_SECRET = os.getenv("PAYPAL_SECRET", "").strip()
PAYPAL_BASE_URL = os.getenv("PAYPAL_BASE_URL", "https://api-m.sandbox.paypal.com").strip()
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
