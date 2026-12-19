import logging

import httpx

from config import get_settings

log = logging.getLogger("rayneops.email")


class NotificationService:
    def send_email(self, to_email: str, subject: str, html_content: str) -> dict:
        """Send transactional email. Mock mode logs only and reports simulated=True."""
        s = get_settings()
        if s.EMAIL_MODE == "mock":
            log.info("[MOCK EMAIL] to=%s subject=%r len=%d (not sent)", to_email, subject, len(html_content))
            return {"sent": False, "simulated": True}

        # EMAIL_MODE=brevo (key presence validated at startup)
        try:
            response = httpx.post(
                "https://api.brevo.com/v3/smtp/email",
                json={
                    "sender": {"email": s.BREVO_SENDER_EMAIL, "name": "RayneOps Social"},
                    "to": [{"email": to_email}],
                    "subject": subject,
                    "htmlContent": html_content,
                },
                headers={"api-key": s.BREVO_API_KEY, "Content-Type": "application/json"},
                timeout=10.0,
            )
            return {"sent": response.status_code == 201, "simulated": False, "status_code": response.status_code}
        except httpx.RequestError as e:
            log.error("Brevo request failed: %s", type(e).__name__)
            return {"sent": False, "simulated": False, "error": type(e).__name__}


notification_service = NotificationService()
