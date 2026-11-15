import email.message
import hashlib
import hmac
import logging
import re
import secrets
import smtplib
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from fastapi import BackgroundTasks, HTTPException, status
import httpx
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.otp import OTPCode
from app.models.user import User

logger = logging.getLogger("learnify.auth")


def generate_otp_code() -> str:
    """Generate a cryptographically secure 6-digit numeric OTP."""
    return str(secrets.randbelow(900000) + 100000)


def hash_otp_code(code: str) -> str:
    """Hash the OTP code with SHA-256 HMAC using SECRET_KEY."""
    return hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        code.strip().encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def verify_otp_code_hash(code: str, code_hash: str) -> bool:
    """Verify the OTP code against its stored HMAC hash in constant time."""
    expected_hash = hash_otp_code(code)
    return hmac.compare_digest(expected_hash, code_hash)


def normalize_email(email_str: str) -> str:
    """Normalize and trim email string."""
    return email_str.strip().lower()


async def create_and_send_email_otp(
    db: AsyncSession,
    background_tasks: BackgroundTasks,
    email_address: str,
    purpose: Literal["REGISTER", "LOGIN_2FA", "PASSWORD_RESET"],
    metadata_json: dict[str, Any] | None = None,
) -> OTPCode:
    """Enforces 60s cooldown, invalidates old OTPs, generates a 6-digit code,

    persists hash and optional metadata, and schedules SMTP email delivery.
    """
    now = datetime.now(timezone.utc)
    clean_email = normalize_email(email_address)

    # 1. 60-Second Cooldown Check
    stmt = (
        select(OTPCode)
        .where(OTPCode.email == clean_email, OTPCode.purpose == purpose)
        .order_by(OTPCode.created_at.desc())
        .limit(1)
    )
    res = await db.execute(stmt)
    latest_otp = res.scalar_one_or_none()

    if latest_otp and latest_otp.created_at:
        elapsed = (now - latest_otp.created_at).total_seconds()
        if elapsed < 60:
            remaining = int(60 - elapsed)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Please wait {max(1, remaining)} seconds before requesting another verification code.",
            )

    # 2. Invalidate previous unused OTPs for this email & purpose
    await db.execute(
        update(OTPCode)
        .where(
            OTPCode.email == clean_email,
            OTPCode.purpose == purpose,
            OTPCode.is_used == False,  # noqa: E712
        )
        .values(is_used=True)
    )

    # 3. Generate 6-digit code & HMAC-SHA256
    raw_code = generate_otp_code()
    code_hash = hash_otp_code(raw_code)
    expires_at = now + timedelta(minutes=10)

    otp = OTPCode(
        email=clean_email,
        purpose=purpose,
        code_hash=code_hash,
        metadata_json=metadata_json,
        attempts=0,
        expires_at=expires_at,
        is_used=False,
    )
    db.add(otp)
    await db.commit()
    await db.refresh(otp)

    # 4. Schedule async background email delivery
    background_tasks.add_task(
        dispatch_email_delivery,
        email_address=clean_email,
        purpose=purpose,
        code=raw_code,
    )

    return otp


async def verify_email_otp(
    db: AsyncSession,
    email_address: str,
    purpose: Literal["REGISTER", "LOGIN_2FA", "PASSWORD_RESET"],
    code: str,
) -> OTPCode:
    """Verifies a 6-digit OTP, checks expiration and lockout (< 5 attempts),

    and marks the code as used upon success.
    """
    clean_email = normalize_email(email_address)
    now = datetime.now(timezone.utc)

    # Find the most recent active OTP
    stmt = (
        select(OTPCode)
        .where(
            OTPCode.email == clean_email,
            OTPCode.purpose == purpose,
            OTPCode.is_used == False,  # noqa: E712
        )
        .order_by(OTPCode.created_at.desc())
        .limit(1)
    )
    res = await db.execute(stmt)
    otp = res.scalar_one_or_none()

    if not otp:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code. Please request a new one.",
        )

    # Check expiration
    if otp.expires_at < now:
        otp.is_used = True
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification code has expired. Please request a new code.",
        )

    # Check lockout
    if otp.attempts >= 5:
        otp.is_used = True
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum verification attempts exceeded. Please request a new code.",
        )

    # Verify code hash
    if not verify_otp_code_hash(code, otp.code_hash):
        otp.attempts += 1
        if otp.attempts >= 5:
            otp.is_used = True
        await db.commit()
        remaining = max(0, 5 - otp.attempts)
        if remaining == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Maximum verification attempts exceeded. Please request a new code.",
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid verification code. {remaining} attempt(s) remaining.",
        )

    # Valid code
    otp.is_used = True
    await db.commit()
    return otp


# ---------------------------------------------------------------------------
# Email Delivery Providers: Brevo (HTTP API) & Original SMTP (Gmail)
# ---------------------------------------------------------------------------


async def _send_email_brevo(email_address: str, purpose: str, code: str) -> bool:
    """Delivers 6-digit OTP code via Brevo HTTP REST API (Port 443 - works on Render Free Tier).

    Uses Brevo transactional email API v3.
    """
    if not settings.BREVO_API_KEY:
        logger.warning("BREVO_API_KEY is not set. Cannot send email via Brevo.")
        print("[BREVO WARNING] BREVO_API_KEY is missing in environment variables.", flush=True)
        return False

    subject_map = {
        "REGISTER": "Verify Your Email - Learnify",
        "LOGIN_2FA": "Your Login Verification Code - Learnify",
        "PASSWORD_RESET": "Reset Your Learnify Password",
    }
    subject = subject_map.get(purpose, "Learnify Verification Code")
    sender_email = settings.BREVO_SENDER_EMAIL or settings.SMTP_USER or "learnifiedbyud@gmail.com"
    sender_name = settings.BREVO_SENDER_NAME or "Learnify"

    body_text = (
        f"Hello,\n\n"
        f"Your 6-digit Learnify verification code is: {code}\n\n"
        f"This code will expire in 10 minutes. If you did not request this, please ignore this email.\n\n"
        f"— The Learnify Team"
    )

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>{subject}</title>
      <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0c10; color: #f4f4f5; margin: 0; padding: 24px; }}
        .card {{ max-width: 480px; margin: 0 auto; background-color: #12141c; border: 1px solid #222634; border-radius: 12px; padding: 32px; box-shadow: 0 8px 24px rgba(0,0,0,0.5); }}
        .header {{ text-align: center; margin-bottom: 24px; }}
        .title {{ color: #ffffff; font-size: 20px; font-weight: 700; margin: 0; }}
        .code-box {{ background-color: #08090d; border: 1px solid #10b981; border-radius: 8px; text-align: center; padding: 18px; margin: 24px 0; }}
        .otp-code {{ font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #10b981; font-family: monospace; }}
        .footer {{ color: #71717a; font-size: 12px; text-align: center; margin-top: 24px; border-top: 1px solid #1e2230; padding-top: 16px; }}
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h2 class="title">{subject}</h2>
        </div>
        <p style="color: #a1a1aa; font-size: 14px; line-height: 1.5;">
          Hello, please use the following 6-digit verification code to complete your request on <strong>Learnify</strong>:
        </p>
        <div class="code-box">
          <div class="otp-code">{code}</div>
        </div>
        <p style="color: #a1a1aa; font-size: 13px; line-height: 1.5;">
          This code is valid for <strong>10 minutes</strong>. If you did not request this, you can safely ignore this email.
        </p>
        <div class="footer">
          &copy; Learnify &bull; Daily Learning & Knowledge Habit
        </div>
      </div>
    </body>
    </html>
    """

    headers = {
        "api-key": settings.BREVO_API_KEY.strip(),
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    payload = {
        "sender": {"name": sender_name, "email": sender_email},
        "to": [{"email": email_address}],
        "subject": subject,
        "textContent": body_text,
        "htmlContent": html_content,
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                "https://api.brevo.com/v3/smtp/email",
                headers=headers,
                json=payload,
            )
            if resp.status_code in (200, 201, 202):
                logger.info(f"Successfully sent OTP email to {email_address} via Brevo HTTP API")
                print(f"[BREVO SUCCESS] Verification email delivered to {email_address} via Brevo API", flush=True)
                return True
            else:
                logger.error(f"Brevo API error ({resp.status_code}): {resp.text}")
                print(f"[BREVO ERROR] Status {resp.status_code}: {resp.text}", flush=True)
                return False
    except Exception as exc:
        logger.error(f"Failed to send email via Brevo to {email_address}: {exc}")
        print(f"[BREVO ERROR] Exception while sending email: {exc}", flush=True)
        return False


def _send_email_smtp(email_address: str, purpose: str, code: str) -> bool:
    """Original SMTP approach (Gmail / Custom SMTP on port 587 / 465).

    Note: Port 587/465 is blocked on Render Free Tier ([Errno 101] Network is unreachable),
    but works when upgrading to a paid Render plan or during local development.
    """
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        logger.warning("SMTP_HOST or SMTP_USER not configured. Skipping SMTP delivery.")
        print("[SMTP WARNING] SMTP_HOST or SMTP_USER is missing.", flush=True)
        return False

    subject_map = {
        "REGISTER": "Verify Your Email - Learnify",
        "LOGIN_2FA": "Your Login Verification Code - Learnify",
        "PASSWORD_RESET": "Reset Your Learnify Password",
    }
    subject = subject_map.get(purpose, "Learnify Verification Code")

    msg = email.message.EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.SMTP_USER
    msg["To"] = email_address
    body_text = (
        f"Hello,\n\n"
        f"Your 6-digit Learnify verification code is: {code}\n\n"
        f"This code will expire in 10 minutes. If you did not request this, please ignore this email.\n\n"
        f"— The Learnify Team"
    )
    msg.set_content(body_text)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            server.starttls()
            if settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        logger.info(f"Successfully sent OTP email to {email_address} via SMTP")
        print(f"[SMTP SUCCESS] Verification email delivered to {email_address} via {settings.SMTP_HOST}", flush=True)
        return True
    except Exception as exc:
        logger.error(f"Failed to send OTP email via SMTP to {email_address}: {exc}")
        print(f"[SMTP ERROR] Failed to send email to {email_address}: {exc}", flush=True)
        return False


async def dispatch_email_delivery(
    email_address: str,
    purpose: str,
    code: str,
) -> None:
    """Background task to dispatch OTP via Email and Dev Console logging.

    Active provider is controlled by `EMAIL_PROVIDER` in settings / environment variables:
      - "brevo" (default): Sends via Brevo HTTP REST API (Port 443 - works on Render Free Tier).
      - "smtp": Uses the original Gmail SMTP approach (switch back when on a paid Render plan).
    """
    if settings.AUTH_DEV_LOG_OTP or settings.ENVIRONMENT == "development":
        print(
            "\n" + "=" * 60 + "\n"
            f" [LEARNIFY AUTH OTP]\n"
            f" Purpose: {purpose}\n"
            f" Email:   {email_address}\n"
            f" Code:    {code}\n"
            f" Valid for: 10 minutes\n"
            + "=" * 60 + "\n",
            flush=True,
        )

    provider = (settings.EMAIL_PROVIDER or "brevo").lower().strip()

    if provider == "brevo":
        sent = await _send_email_brevo(email_address, purpose, code)
        if not sent and settings.SMTP_HOST and settings.SMTP_USER:
            print("[PROVIDER FALLBACK] Brevo delivery failed or unconfigured; attempting SMTP fallback...", flush=True)
            _send_email_smtp(email_address, purpose, code)
    elif provider == "smtp":
        sent = _send_email_smtp(email_address, purpose, code)
        if not sent and settings.BREVO_API_KEY:
            print("[PROVIDER FALLBACK] SMTP delivery failed; attempting Brevo fallback...", flush=True)
            await _send_email_brevo(email_address, purpose, code)
    else:
        # Unknown provider string: try Brevo first, then fallback to SMTP
        sent = await _send_email_brevo(email_address, purpose, code)
        if not sent:
            _send_email_smtp(email_address, purpose, code)


async def generate_unique_username(db: AsyncSession, seed: str | None = None) -> str:
    """Generates a unique, URL-safe alphanumeric username."""
    base = "learner"
    if seed:
        cleaned = re.sub(r"[^a-zA-Z0-9_-]", "", seed.split("@")[0].strip().lower())
        if len(cleaned) >= 3:
            base = cleaned[:18]

    # Check if base username is free
    stmt = select(User).where(User.username == base)
    res = await db.execute(stmt)
    if not res.scalar_one_or_none():
        return base

    # Try randomized variants until unique
    for _ in range(50):
        candidate = f"{base}_{secrets.token_hex(2)}"
        stmt = select(User).where(User.username == candidate)
        res = await db.execute(stmt)
        if not res.scalar_one_or_none():
            return candidate

    return f"learner_{secrets.token_hex(4)}"
