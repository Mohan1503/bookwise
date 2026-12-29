"""Sends email through Brevo's web API.

Render's free servers block the usual email (SMTP) ports, so a web API is used instead.
"""
from __future__ import annotations

import logging
from html import escape

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

BREVO_URL = "https://api.brevo.com/v3/smtp/email"


def send_password_reset(email: str, name: str, link: str, minutes: int) -> None:
    """Email a reset link. Problems are logged, never raised: the reader has already been answered."""
    text = (
        f"Hello {name},\n\n"
        "Someone asked to reset the password of your Bookoleaf account. To choose a new password, open this link:\n\n"
        f"{link}\n\n"
        f"It works once, for {minutes} minutes. If you did not ask for this, ignore this email: "
        "your password stays the same.\n\nBookoleaf"
    )
    html = (
        '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#17301f;max-width:520px">'
        f"<p>Hello {escape(name)},</p>"
        "<p>Someone asked to reset the password of your Bookoleaf account.</p>"
        f'<p><a href="{escape(link)}" style="display:inline-block;background:#1f6b45;color:#ffffff;'
        'padding:12px 22px;border-radius:24px;text-decoration:none;font-weight:bold">Choose a new password</a></p>'
        f"<p>The link works once, for {minutes} minutes. If you did not ask for this, ignore this email: "
        "your password stays the same.</p>"
        f'<p style="font-size:13px;color:#5b6b60;word-break:break-all">If the button does not work, copy this address into your browser:<br>'
        f"{escape(link)}</p><p>Bookoleaf</p></div>"
    )
    try:
        response = httpx.post(
            BREVO_URL,
            headers={"api-key": settings.BREVO_API_KEY, "accept": "application/json"},
            json={
                "sender": {"name": "Bookoleaf", "email": settings.EMAIL_FROM},
                "to": [{"email": email}],
                "subject": "Reset your Bookoleaf password",
                "textContent": text,
                "htmlContent": html,
            },
            timeout=20,
        )
    except httpx.HTTPError as exc:
        logger.error("Password reset email could not be sent: %s", type(exc).__name__)
        return
    if response.is_error:
        # Brevo's reply says why (unverified sender, blocked server address…). It holds no reset link.
        logger.error("Brevo refused the password reset email: %s %s", response.status_code, response.text[:300])
