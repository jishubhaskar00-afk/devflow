import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger(__name__)


def send_transactional_email(to_email: str, subject: str, html_body: str, text_body: str) -> bool:
    """
    Sends email via SMTP when configured; otherwise logs the delivery attempt in development.
    Returns True if dispatched via SMTP, False if skipped/logged in dev mode.
    """
    if not settings.is_smtp_configured:
        logger.info("SMTP not configured; skipping real email dispatch to %s (%s)", to_email, subject)
        return False

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.EMAIL_FROM
    msg["To"] = to_email
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
        server.starttls()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.send_message(msg)
    return True
