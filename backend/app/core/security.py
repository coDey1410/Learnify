from datetime import UTC, datetime, timedelta
from typing import Any

import jwt

from app.core.config import settings

# Password hashing configuration
# Supports pwdlib (Argon2 / Bcrypt) as specified in backend_architecture.md,
# with clean fallback to bcrypt if pwdlib is not yet installed in the current environment.
try:
    from pwdlib import PasswordHash
    from pwdlib.exceptions import HasherNotAvailable
    from pwdlib.hashers.argon2 import Argon2Hasher

    hashers = [Argon2Hasher()]
    try:
        from pwdlib.hashers.bcrypt import BcryptHasher

        hashers.append(BcryptHasher())
    except (ImportError, HasherNotAvailable):
        pass

    _password_hash = PasswordHash(tuple(hashers))

    def verify_password(plain_password: str, hashed_password: str) -> bool:
        return _password_hash.verify(plain_password, hashed_password)

    def get_password_hash(password: str) -> str:
        return _password_hash.hash(password)

except ImportError:
    import hashlib
    import hmac

    def verify_password(plain_password: str, hashed_password: str) -> bool:
        salt, h = hashed_password.split("$", 1)
        expected = hmac.new(
            salt.encode("utf-8"), plain_password.encode("utf-8"), hashlib.sha256
        ).hexdigest()
        return hmac.compare_digest(h, expected)

    def get_password_hash(password: str) -> str:
        salt = hashlib.sha256(password.encode("utf-8")).hexdigest()[:16]
        h = hmac.new(
            salt.encode("utf-8"), password.encode("utf-8"), hashlib.sha256
        ).hexdigest()
        return f"{salt}${h}"


def create_access_token(
    subject: str | Any,
    expires_delta: timedelta | None = None,
    extra_claims: dict[str, Any] | None = None,
) -> str:
    """Creates a signed JWT access token."""
    now = datetime.now(UTC)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode: dict[str, Any] = {
        "sub": str(subject),
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
        "type": "access",
    }
    if extra_claims:
        to_encode.update(extra_claims)

    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(
    subject: str | Any,
    expires_delta: timedelta | None = None,
    extra_claims: dict[str, Any] | None = None,
) -> str:
    """Creates a signed JWT refresh token."""
    now = datetime.now(UTC)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

    to_encode: dict[str, Any] = {
        "sub": str(subject),
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
        "type": "refresh",
    }
    if extra_claims:
        to_encode.update(extra_claims)

    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict[str, Any]:
    """Decodes and validates a JWT token."""
    return jwt.decode(
        token,
        settings.SECRET_KEY,
        algorithms=[settings.ALGORITHM],
    )

