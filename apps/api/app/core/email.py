"""Email delivery abstraction used by the password-reset workflow."""

import logging
import smtplib
from email.message import EmailMessage
from typing import Protocol

from app.core.config import Settings

logger = logging.getLogger(__name__)


class EmailSender(Protocol):
    """Transport used to deliver security-sensitive messages."""

    def send(self, recipient: str, subject: str, body: str) -> None: ...


class NoopEmailSender:
    """Local-development sender that deliberately delivers nothing."""

    def send(self, recipient: str, subject: str, body: str) -> None:
        """Ignore the message without logging its contents."""


class SMTPEmailSender:
    """SMTP sender for a configured, verified email service."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def send(self, recipient: str, subject: str, body: str) -> None:
        """Deliver a message; log only generic failure metadata."""
        if not self._settings.smtp_host:
            return

        message = EmailMessage()
        message["Subject"] = subject
        message["From"] = self._settings.smtp_from_email
        message["To"] = recipient
        message.set_content(body)

        try:
            with smtplib.SMTP(
                self._settings.smtp_host, self._settings.smtp_port, timeout=10
            ) as client:
                if self._settings.smtp_use_tls:
                    client.starttls()
                if self._settings.smtp_username and self._settings.smtp_password:
                    client.login(
                        self._settings.smtp_username,
                        self._settings.smtp_password.get_secret_value(),
                    )
                client.send_message(message)
        except smtplib.SMTPException:
            logger.error("Password reset email delivery failed via configured SMTP service")
