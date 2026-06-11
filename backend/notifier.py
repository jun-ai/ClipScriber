"""Email notifications via Resend.

Currently sends ALL notifications to the site owner (俊哥).
Uses the Resend dev domain (onboarding@resend.dev) which can only send
to verified addresses. For sending to end-users, add a custom domain
in Resend Dashboard later.
"""

import os
import resend as _resend

_resend.api_key = os.getenv("RESEND_API_KEY", "")
_owner_email = os.getenv("OWNER_EMAIL", "yjun44205@gmail.com")
_from = "ClipScriber <onboarding@resend.dev>"


def is_configured() -> bool:
    # Re-read on every call — covers the case where .env was loaded AFTER
    # this module was first imported (e.g. dotenv loaded after startup).
    key = os.getenv("RESEND_API_KEY", "")
    if not key:
        return False
    if not _resend.api_key:
        _resend.api_key = key
    return True


def _send(to: str, subject: str, html: str):
    if not is_configured():
        return
    try:
        _resend.Emails.send({
            "from": _from,
            "to": to,
            "subject": subject,
            "html": html,
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"[email] Failed to send to {to}: {e}")


def notify_new_payment(user_email: str, user_name: str,
                       plan: str, amount: str, currency: str,
                       provider: str = "PayPal"):
    """Notify owner: someone paid!"""
    _send(
        _owner_email,
        f"[ClipScriber] New {plan} payment: {currency.upper()} {amount}",
        f"""
        <h2>New Payment</h2>
        <table style="border-collapse:collapse;font-size:14px">
          <tr><td style="padding:4px 12px;color:#888">User</td><td>{user_name} ({user_email})</td></tr>
          <tr><td style="padding:4px 12px;color:#888">Plan</td><td><b>{plan}</b></td></tr>
          <tr><td style="padding:4px 12px;color:#888">Amount</td><td>{currency.upper()} {amount}</td></tr>
          <tr><td style="padding:4px 12px;color:#888">Provider</td><td>{provider}</td></tr>
        </table>
        """,
    )


def notify_refund(user_email: str, user_name: str,
                  plan: str, amount: str, currency: str,
                  refund_id: str = ""):
    """Notify owner: someone refunded."""
    _send(
        _owner_email,
        f"[ClipScriber] Refund: {currency.upper()} {amount} ({user_name})",
        f"""
        <h2>Refund Processed</h2>
        <table style="border-collapse:collapse;font-size:14px">
          <tr><td style="padding:4px 12px;color:#888">User</td><td>{user_name} ({user_email})</td></tr>
          <tr><td style="padding:4px 12px;color:#888">Plan</td><td>{plan}</td></tr>
          <tr><td style="padding:4px 12px;color:#888">Amount</td><td>{currency.upper()} {amount}</td></tr>
          <tr><td style="padding:4px 12px;color:#888">Refund ID</td><td>{refund_id or 'N/A'}</td></tr>
        </table>
        <p style="color:#e55;font-weight:bold">User tier has been downgraded to free.</p>
        """,
    )


def notify_new_user(user_email: str, user_name: str):
    """Notify owner: new user signed up."""
    _send(
        _owner_email,
        f"[ClipScriber] New user: {user_name}",
        f"""
        <h2>New User Signed Up</h2>
        <p><b>{user_name}</b> ({user_email}) just signed in for the first time.</p>
        """,
    )
