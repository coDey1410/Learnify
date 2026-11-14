import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
import httpx
from jwt.exceptions import PyJWTError
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_password_hash,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import (
    ForgotPasswordRequest,
    GoogleAuthRequest,
    LoginInitRequest,
    LoginInitResponse,
    LoginVerifyRequest,
    MessageResponse,
    RegisterInitRequest,
    RegisterVerifyRequest,
    ResetPasswordRequest,
    TokenRefreshRequest,
    TokenResponse,
    UserResponse,
)
from app.services import otp_service, streak_service

router = APIRouter(prefix="/auth", tags=["Auth"])


# ---------------------------------------------------------------------------
# 1. Sign Up Flow (2-Step: Init -> Email OTP Verify -> Account Created)
# ---------------------------------------------------------------------------


@router.post(
    "/register/init",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Initialize registration by validating uniqueness and emailing a 6-digit OTP",
)
async def register_init(
    data: RegisterInitRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    # Check for existing email or username in users table
    stmt = select(User).where(
        or_(
            User.email == data.email,
            User.username == data.username,
        )
    )
    result = await db.execute(stmt)
    existing_user = result.scalar_one_or_none()
    if existing_user:
        if existing_user.email == data.email:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email already exists",
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this username already exists",
        )

    # Hash the password with Argon2 for pending registration
    hashed_password = get_password_hash(data.password)

    # Store registration metadata with OTP code
    await otp_service.create_and_send_email_otp(
        db=db,
        background_tasks=background_tasks,
        email_address=data.email,
        purpose="REGISTER",
        metadata_json={
            "username": data.username,
            "hashed_password": hashed_password,
        },
    )

    return MessageResponse(
        message=f"Verification code sent to {data.email}",
        expires_in=600,
    )


@router.post(
    "/register",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Register account (alias for /register/init)",
)
async def register_legacy(
    data: RegisterInitRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    return await register_init(data, background_tasks, db)


@router.post(
    "/register/verify",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Verify registration OTP and create the user account",
)
async def register_verify(
    data: RegisterVerifyRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    # Verify the REGISTER OTP
    otp = await otp_service.verify_email_otp(
        db=db,
        email_address=data.email,
        purpose="REGISTER",
        code=data.code,
    )

    if not otp.metadata_json or "username" not in otp.metadata_json or "hashed_password" not in otp.metadata_json:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration session data is missing or corrupted. Please restart registration.",
        )

    username: str = otp.metadata_json["username"]
    hashed_password: str = otp.metadata_json["hashed_password"]

    # Re-check uniqueness in case of concurrent sign-up
    stmt = select(User).where(
        or_(
            User.email == data.email,
            User.username == username,
        )
    )
    result = await db.execute(stmt)
    conflict = result.scalar_one_or_none()
    if conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email or username was registered while awaiting verification",
        )

    # Create user row
    user = User(
        username=username,
        email=data.email,
        password_hash=hashed_password,
        display_name=username.capitalize()[:64],
        is_email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    # Issue JWT tokens
    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
        is_new_user=True,
    )


# ---------------------------------------------------------------------------
# 2. Sign In Flow (2-Step: Password Check -> Email 2FA OTP -> Access)
# ---------------------------------------------------------------------------


@router.post(
    "/login/init",
    response_model=LoginInitResponse,
    summary="Validate credentials and email a 6-digit login 2FA OTP",
)
async def login_init(
    data: LoginInitRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
) -> LoginInitResponse:
    identifier = data.identifier.strip().lower()
    stmt = select(User).where(
        or_(
            User.email == identifier,
            User.username == identifier,
        )
    )
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.password_hash:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This account was created with Google OAuth. Please sign in with Google or use Forgot Password to set a password.",
        )

    if not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Send 6-digit login 2FA code
    await otp_service.create_and_send_email_otp(
        db=db,
        background_tasks=background_tasks,
        email_address=user.email,
        purpose="LOGIN_2FA",
    )

    return LoginInitResponse(
        otp_required=True,
        email=user.email,
        message=f"Verification code sent to {user.email}",
    )


@router.post(
    "/login",
    response_model=LoginInitResponse,
    include_in_schema=False,
)
async def login_legacy(
    data: LoginInitRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
) -> LoginInitResponse:
    return await login_init(data, background_tasks, db)


@router.post(
    "/login/verify",
    response_model=TokenResponse,
    summary="Verify login 2FA OTP and issue JWT access & refresh tokens",
)
async def login_verify(
    data: LoginVerifyRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    # Verify the LOGIN_2FA OTP
    await otp_service.verify_email_otp(
        db=db,
        email_address=data.email,
        purpose="LOGIN_2FA",
        code=data.code,
    )

    stmt = select(User).where(User.email == data.email)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found",
        )

    # Update streak
    await streak_service.check_and_update_streak(db, user)
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
        is_new_user=False,
    )


# ---------------------------------------------------------------------------
# 3. Google OAuth 2.0 Sign In / Sign Up
# ---------------------------------------------------------------------------


@router.post(
    "/google",
    response_model=TokenResponse,
    summary="Sign in or create account via Google OAuth 2.0 credential ID token",
)
async def google_auth(
    data: GoogleAuthRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    # 1. Verify ID token with Google's tokeninfo endpoint
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": data.id_token},
            )
            if resp.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid or expired Google ID token",
                )
            payload = resp.json()
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Failed to connect to Google authentication service",
        ) from exc

    google_sub: str | None = payload.get("sub")
    email: str | None = payload.get("email")
    name: str = payload.get("name") or payload.get("given_name") or "Learner"
    picture: str | None = payload.get("picture")

    if not google_sub or not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google token payload missing required subject (sub) or email claim",
        )

    normalized_email = email.strip().lower()

    # Optional audience check if configured
    if settings.GOOGLE_CLIENT_ID:
        token_aud = payload.get("aud")
        if token_aud != settings.GOOGLE_CLIENT_ID:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google token audience mismatch",
            )

    # 2. Check if user exists by google_sub
    stmt = select(User).where(User.google_sub == google_sub)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    is_new_user = False

    # 3. If not found by google_sub, check if an existing account has the same email
    if not user:
        stmt = select(User).where(User.email == normalized_email)
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()
        if user:
            # Link Google sub & ensure email is marked verified
            user.google_sub = google_sub
            user.is_email_verified = True
            if not user.avatar_url and picture:
                user.avatar_url = picture

    # 4. If still not found, create new user
    if not user:
        is_new_user = True
        unique_username = await otp_service.generate_unique_username(
            db, seed=normalized_email or name
        )
        user = User(
            username=unique_username,
            email=normalized_email,
            display_name=name[:64],
            avatar_url=picture,
            google_sub=google_sub,
            is_email_verified=True,
            password_hash=None,
        )
        db.add(user)

    await db.commit()
    await db.refresh(user)

    if not is_new_user:
        await streak_service.check_and_update_streak(db, user)
        await db.commit()
        await db.refresh(user)

    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
        is_new_user=is_new_user,
    )


# ---------------------------------------------------------------------------
# 4. Forgot & Reset Password Flow
# ---------------------------------------------------------------------------


@router.post(
    "/password/forgot",
    response_model=MessageResponse,
    summary="Request a password reset OTP for a registered email",
)
async def forgot_password(
    data: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    stmt = select(User).where(User.email == data.email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if user:
        try:
            await otp_service.create_and_send_email_otp(
                db=db,
                background_tasks=background_tasks,
                email_address=data.email,
                purpose="PASSWORD_RESET",
            )
        except HTTPException as exc:
            if exc.status_code == status.HTTP_429_TOO_MANY_REQUESTS:
                raise exc

    return MessageResponse(
        message="If an account matches this email, a password reset code has been sent."
    )


@router.post(
    "/password/reset",
    response_model=MessageResponse,
    summary="Reset password using a valid 6-digit OTP",
)
async def reset_password(
    data: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    # 1. Verify OTP code
    await otp_service.verify_email_otp(
        db=db,
        email_address=data.email,
        purpose="PASSWORD_RESET",
        code=data.code,
    )

    # 2. Look up user
    stmt = select(User).where(User.email == data.email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found",
        )

    # 3. Update password hash
    user.password_hash = get_password_hash(data.new_password)
    await db.commit()

    return MessageResponse(
        message="Password reset successfully. You can now log in with your new password."
    )


# ---------------------------------------------------------------------------
# 5. Session Helpers (Refresh Token & /me)
# ---------------------------------------------------------------------------


@router.post(
    "/refresh",
    response_model=TokenResponse,
    summary="Refresh access token using a valid refresh token",
)
async def refresh_token_endpoint(
    data: TokenRefreshRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired refresh token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_token(data.refresh_token)
        user_id_str: str | None = payload.get("sub")
        token_type: str | None = payload.get("type")
        if not user_id_str or token_type != "refresh":
            raise credentials_exception
        user_id = uuid.UUID(user_id_str)
    except (PyJWTError, ValueError):
        raise credentials_exception

    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    new_access_token = create_access_token(user.id)
    return TokenResponse(
        access_token=new_access_token,
        refresh_token=data.refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
        is_new_user=False,
    )


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current authenticated user profile and streak stats",
)
async def get_me(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    await streak_service.check_and_update_streak(db, current_user)
    await db.commit()
    await db.refresh(current_user)
    return UserResponse.model_validate(current_user)
