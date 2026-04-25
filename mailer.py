# =============================================================================
# mailer.py — Email Sending via Resend
# All email logic lives here. Called from app.py routes.
# =============================================================================

import os
import resend
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

# ─── Configuration ─────────────────────────────────────────────────────────
# Set RESEND_API_KEY in your terminal before running:
#   $env:RESEND_API_KEY="re_..."
#
# SENDER_EMAIL must be a verified domain in your Resend account.
# For testing without a domain, use: onboarding@resend.dev  (sends only to
# the account owner's email)

RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
SENDER_EMAIL   = os.getenv("SENDER_EMAIL", "onboarding@resend.dev")
SENDER_NAME    = os.getenv("SENDER_NAME", "Smart Notify")


def build_html_body(subject: str, message: str) -> str:
    """
    Returns a styled HTML email body.
    Used by send_notification() below.
    """
    timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")
    return f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="margin:0;padding:0;background:#04040f;font-family:'Segoe UI',Arial,sans-serif;">
      <div style="max-width:600px;margin:40px auto;background:#0d0d22;border:1px solid rgba(124,58,237,0.3);border-radius:16px;overflow:hidden;">

        <!-- Header -->
        <div style="background:linear-gradient(135deg,#4c1d95,#1e1b4b);padding:28px 32px;text-align:center;">
          <div style="font-size:32px;margin-bottom:8px;">⚡</div>
          <h1 style="margin:0;color:#a78bfa;font-size:22px;letter-spacing:3px;">SMART NOTIFY</h1>
          <p style="margin:4px 0 0;color:#6b7280;font-size:12px;letter-spacing:1px;">Notification System</p>
        </div>

        <!-- Body -->
        <div style="padding:32px;">
          <h2 style="color:#e2e2ff;margin:0 0 16px;">{subject}</h2>
          <div style="color:#c4c4dc;font-size:15px;line-height:1.8;white-space:pre-wrap;
                      background:#080818;border:1px solid rgba(124,58,237,0.15);
                      border-radius:10px;padding:20px;">
            {message}
          </div>
        </div>

        <!-- Footer -->
        <div style="border-top:1px solid rgba(124,58,237,0.15);padding:16px 32px;
                    text-align:center;color:#4b4b7a;font-size:11px;">
          Sent via Smart Notification System · {timestamp}
        </div>

      </div>
    </body>
    </html>
    """


def send_notification(recipients: list, subject: str, message: str) -> tuple[bool, str | None]:
    """
    Send an email to one or more recipients via Resend.

    Args:
        recipients  — list of email strings, e.g. ["a@x.com", "b@x.com"]
        subject     — email subject line
        message     — plain-text body (also embedded in styled HTML)

    Returns:
        (True, None)        on success
        (False, error_str)  on failure
    """
    if not RESEND_API_KEY:
        return False, "RESEND_API_KEY is not set. Run: $env:RESEND_API_KEY='re_...'"

    try:
        resend.api_key = RESEND_API_KEY

        clean_recipients = [r.strip() for r in recipients if r.strip()]

        params: resend.Emails.SendParams = {
            "from": f"{SENDER_NAME} <{SENDER_EMAIL}>",
            "to":   clean_recipients,
            "subject": subject,
            "html": build_html_body(subject, message),
        }

        email = resend.Emails.send(params)

        # Resend returns an object with an 'id' on success
        if email and email.get("id"):
            return True, None
        else:
            return False, f"Resend returned unexpected response: {email}"

    except Exception as exc:
        return False, str(exc)
