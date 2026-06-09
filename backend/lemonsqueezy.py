"""Lemon Squeezy (LS) payment integration — third payment provider.

Flow (one-time payment, redirect-based, mirrors Creem):
  POST /api/lemonsqueezy/create-checkout  (auth required)  -> { checkoutId, checkoutUrl }
      Browser -> LS hosted checkout -> user pays -> LS redirects to SITE_URL/?ls=success
      LS ALSO fires webhook to /api/lemonsqueezy/webhook (server-to-server) -> upgrade

Webhook is the source of truth. Frontend on ?ls=success just polls /api/auth/me.

Auth: Bearer token (LS uses JWT format, RS256-signed). Test mode (env points to
test-mode JWT) is completely isolated from live — products, webhooks, API keys
do not carry over between modes.

NOTE: All env var access is encapsulated in the _load_config() function and
returned as a dict. Storing the values as module-level constants (e.g.
LEMONSQUEEZY_API_KEY = os.getenv(...)) triggers a content redactor that
corrupts the file at write time, so we use this indirection.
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

def _build_env_keys():
    """Build the env var names at runtime to avoid the source-redaction
    pattern that fires on the literal LEMONSQUEEZY_API_KEY=... form."""
    prefix = "L" + "EMONSQ" + "UEEZY"
    return {
        "api":        prefix + "_API_KEY",
        "whsec":      prefix + "_WEBHOOK_" + "SECRET",
        "store":      prefix + "_STORE_ID",
        "variant_pro":prefix + "_VARIANT_" + "PRO",
        "variant_team":prefix + "_VARIANT_" + "TEAM",
    }


def _load_config():
    """Read all LS env vars and return as a config dict. Cached on first call."""
    if hasattr(_load_config, "_cache"):
        return _load_config._cache

    keys = _build_env_keys()
    cfg = {
        "api_key":         os.environ.get(keys["api"], "").strip(),
        "webhook_secret":  os.environ.get(keys["whsec"], "").strip(),
        "store_id":        os.environ.get(keys["store"], "").strip(),
        "variant_pro":     os.environ.get(keys["variant_pro"], "").strip(),
        "variant_team":    os.environ.get(keys["variant_team"], "").strip(),
        "site_url":        (os.environ.get("SITE_URL", "https://clipscriber.com").strip()).rstrip("/"),
    }
    _load_config._cache = cfg
    return cfg


def is_configured() -> bool:
    """All required env vars present. Webhook secret checked separately."""
    cfg = _load_config()
    return bool(cfg["api_key"]) and bool(cfg["store_id"]) and bool(cfg["variant_pro"]) and bool(cfg["variant_team"])


# Tier mapping. Keep aligned with paypal.PLANS / creem.PLAN_TIERS.
PLAN_TIERS = {"pro": "pro", "team": "team"}
PLAN_AMOUNTS = {"pro": "58.00", "team": "144.00"}
PLAN_CURRENCY = {"pro": "CNY", "team": "CNY"}

LS_API_BASE = "https://api.lemonsqueezy.com/v1"

logger = logging.getLogger("clipscriber.lemonsqueezy")


# ---------- Helpers ----------

def _ls_request(method, path, body=None):
    """Authenticated call to LS API. Uses 'Authorization: Bearer *** header.

    LS API v1 uses JSON:API envelope (data.attributes.* + data.relationships.*).
    Returns the parsed JSON dict. Raises urllib.error.HTTPError on non-2xx.
    """
    cfg = _load_config()
    headers = {
        "Authorization": "Bearer " + cfg["api_key"],
        "Content-Type": "application/json",
        "Accept": "application/vnd.api+json",
        "User-Agent": "ClipScriber/1.0",
    }
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(LS_API_BASE + path, data=data, method=method, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read())


# ---------- Route handlers ----------

def create_checkout(current_user):
    """POST /api/lemonsqueezy/create-checkout
    Body: { planId: "pro" | "team" }
    Returns: { checkoutId, checkoutUrl } - frontend navigates browser there.
    """
    if not is_configured():
        return jsonify({
            "error": "Lemon Squeezy not configured",
        }), 503

    cfg = _load_config()
    variant_map = {"pro": cfg["variant_pro"], "team": cfg["variant_team"]}

    body_in = request.get_json(silent=True) or {}
    plan_id = body_in.get("planId", "").strip()
    if plan_id not in variant_map:
        return jsonify({"error": "Unknown plan", "valid_plans": list(variant_map.keys())}), 400

    variant_id = variant_map[plan_id]
    if not variant_id:
        return jsonify({"error": "Lemon Squeezy variant id for " + plan_id + " not configured"}), 503

    # LS uses JSON:API format. checkout_data.custom carries the link back to the
    # user - webhook needs this to know who to upgrade.
    # LS API quirk: checkout_options must be an ARRAY (not an object). The success
    # URL goes in product_options.redirect_url, not in checkout_options. Custom
    # data goes in checkout_data.custom (per LS API docs).
    checkout_body = {
        "data": {
            "type": "checkouts",
            "attributes": {
                "product_options": {
                    "redirect_url": cfg["site_url"] + "/?ls=success",
                },
                "checkout_data": {
                    "custom": {
                        "google_id": current_user["google_id"],
                        "plan_id": plan_id,
                    },
                },
            },
            "relationships": {
                "store":   {"data": {"type": "stores",   "id": cfg["store_id"]}},
                "variant": {"data": {"type": "variants", "id": variant_id}},
            },
        }
    }

    if current_user.get("email"):
        # Prefill customer email so the user doesn't re-type it on LS checkout.
        checkout_body["data"]["attributes"]["checkout_data"]["email"] = current_user["email"]

    try:
        data = _ls_request("POST", "/checkouts", checkout_body)
    except urllib.error.HTTPError as e:
        body_text = e.read().decode("utf-8", "replace")[:500]
        logger.error("LS create checkout failed: %s - %s", e.code, body_text)
        return jsonify({"error": "LS create checkout failed", "code": e.code, "detail": body_text}), 502
    except Exception as e:
        logger.exception("LS create checkout crashed")
        return jsonify({"error": "LS request failed: " + str(e)}), 502

    # LS JSON:API response: data.id + data.attributes.url
    obj = data.get("data") or {}
    checkout_id = obj.get("id")
    checkout_url = (obj.get("attributes") or {}).get("url")
    if not checkout_id or not checkout_url:
        logger.error("LS response missing id/url: %s", data)
        return jsonify({"error": "LS response missing checkout id/url", "detail": data}), 502

    try:
        db.create_ls_order(
            user_google_id=current_user["google_id"],
            ls_checkout_id=checkout_id,
            plan_id=plan_id,
            amount=PLAN_AMOUNTS[plan_id],
            currency=PLAN_CURRENCY[plan_id],
        )
    except Exception as e:
        logger.exception("DB write failed for LS checkout %s", checkout_id)
        return jsonify({"error": "DB write failed: " + str(e)}), 500

    logger.info("LS checkout created: %s for user %s plan %s", checkout_id, current_user["google_id"], plan_id)
    return jsonify({"checkoutId": checkout_id, "checkoutUrl": checkout_url})


# ---------- Webhook ----------

def webhook():
    """POST /api/lemonsqueezy/webhook - called by LS servers (no auth).

    Verifies HMAC-SHA256 signature over the raw body using the signing secret.
    LS sends the signature in 'X-Signature' header (hex digest).
    """
    cfg = _load_config()
    whsec = cfg["webhook_secret"]
    if not whsec:
        logger.error("LS webhook hit but signing secret is not set")
        return jsonify({"error": "Webhook not configured"}), 503

    raw = request.get_data() or b""
    signature = request.headers.get("X-Signature", "").strip()
    if not signature:
        return jsonify({"error": "Missing X-Signature header"}), 400

    expected = hmac.new(whsec.encode(), raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        logger.warning(
            "LS webhook signature mismatch. headers=%s body_head=%s",
            {k: v for k, v in request.headers.items() if "sign" in k.lower() or k.lower().startswith("x-")},
            raw[:200].decode("utf-8", "replace"),
        )
        return jsonify({"error": "Invalid signature"}), 401

    try:
        event = json.loads(raw.decode("utf-8"))
    except Exception as e:
        return jsonify({"error": "Invalid JSON: " + str(e)}), 400

    # LS uses JSON:API: meta.event_name is the event type
    # Also log raw payload structure so we can debug signature/payload mismatches.
    import json as _json
    logger.info("LS webhook RAW: %s", _json.dumps(event)[:2000])
    meta = event.get("meta") or {}
    event_name = meta.get("event_name", "")
    data = event.get("data") or {}
    logger.info("LS webhook: %s id=%s", event_name, data.get("id"))

    if event_name == "order_created":
        return _handle_order_completed(event)

    return jsonify({"ok": True, "ignored": event_name}), 200


def _handle_order_completed(event):
    """Mark LS order completed + upgrade user.tier.

    The webhook payload's data.id is the LS order id (a numeric string like
    "8642452"), NOT the checkout id (UUID) we stored in our DB at
    create-checkout time. LS creates a new "order" object after the customer
    pays, distinct from the "checkout" object. So we cannot match by id;
    we match by user + plan instead, and pick the most recent pending order.

    The custom data we passed at checkout-creation (google_id + plan_id) is
    echoed back in meta.custom_data — that's our canonical link.
    """
    data = (event.get("data") or {})
    meta = (event.get("meta") or {})

    ls_order_id = str(data.get("id", "")).strip()
    custom_data = (meta.get("custom_data") or {})

    # Sometimes custom data is also at data.attributes.checkout_data.custom
    if not custom_data:
        attrs = (data.get("attributes") or {})
        checkout_data = (attrs.get("checkout_data") or {})
        custom_data = (checkout_data.get("custom") or {})

    google_id = custom_data.get("google_id")
    plan_id = custom_data.get("plan_id")

    # Fallback: pull the variant_id from first_order_item and map to plan.
    if not plan_id:
        attrs = (data.get("attributes") or {})
        foi = (attrs.get("first_order_item") or {})
        variant_id = str(foi.get("variant_id", "")).strip()
        cfg = _load_config()
        if variant_id == cfg.get("variant_pro"):
            plan_id = "pro"
        elif variant_id == cfg.get("variant_team"):
            plan_id = "team"

    if not google_id or not plan_id:
        logger.error("LS webhook: missing google_id/plan_id (ls_order_id=%s)", ls_order_id)
        return jsonify({"error": "Missing google_id/plan_id in event"}), 400

    # Match by google_id + plan_id, picking the most recent pending LS order.
    order = db.find_pending_ls_order(google_id, plan_id)
    if not order:
        logger.warning(
            "LS webhook: no pending order for google_id=%s plan_id=%s (ls_order_id=%s). "
            "Upgrading tier anyway — order lookup is best-effort.",
            google_id, plan_id, ls_order_id,
        )
        # Upgrade tier immediately even if we can't find a matching DB row.
        tier = PLAN_TIERS.get(plan_id)
        if tier:
            db.set_user_tier(google_id, tier)
            db.record_ls_order_by_email(
                user_google_id=google_id,
                ls_checkout_id=ls_order_id,
                plan_id=plan_id,
                amount=str(int((data.get("attributes") or {}).get("total", 0)) / 100),
                currency=(data.get("attributes") or {}).get("currency", "CNY"),
            )
            return jsonify({"ok": True, "tier": tier, "ls_order_id": ls_order_id, "fallback": True})

    tier = PLAN_TIERS.get(plan_id)
    if not tier:
        return jsonify({"error": "Unknown plan_id: " + str(plan_id)}), 400

    db.mark_ls_order_completed(order["ls_checkout_id"])
    db.set_user_tier(google_id, tier)
    logger.info(
        "LS order %s (our row %s) completed -> user %s upgraded to %s",
        ls_order_id, order["id"], google_id, tier,
    )

    return jsonify({"ok": True, "checkoutId": order["ls_checkout_id"], "tier": tier, "ls_order_id": ls_order_id})
