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


def _send_email_smtp(email_address: str, purpose: str, code: str) -> None:
    """Sends OTP via SMTP with fallback error logging."""
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        return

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
        logger.info(f"Successfully sent OTP email to {email_address}")
        print(f"[SMTP SUCCESS] Verification email delivered to {email_address} via {settings.SMTP_HOST}", flush=True)
    except Exception as exc:
        logger.error(f"Failed to send OTP email via SMTP to {email_address}: {exc}")
        print(f"[SMTP ERROR] Failed to send email to {email_address}: {exc}", flush=True)


async def dispatch_email_delivery(
    email_address: str,
    purpose: str,
    code: str,
) -> None:
    """Background task to dispatch OTP via Email and Dev Console logging."""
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
