<!-- # Multi-Channel Authentication & OTP Verification Specification (`backend/` & `web_app/`)

## 1. Overview & Architecture
Expand the existing stateless JWT (`pyjwt` + `pwdlib[argon2]`) authentication system to support:
1. **Google OAuth 2.0 Sign-In / Sign-Up** (Verify Google `id_token` on backend, auto-link or create account).
2. **Email + 6-Digit OTP Verification** (Passwordless login/signup OR email verification during registration).
3. **Phone Number (E.164) + 6-Digit SMS OTP** (Login/signup via mobile number).
4. **Forgot Password / Reset Password Flow** (Request OTP via Email/Phone -> Verify OTP -> Set new Argon2 password).

All successful authentication flows must issue the exact same Learnify `access_token` and `refresh_token` JWT pair so the rest of the application (`web_app/` and `mobile_apps/`) requires zero changes to protected API calls.

---

## 2. Database Schema Updates (`backend/app/models/user.py` & `otp.py`)

### A. Update `users` Table
Modify the `User` model to support passwordless (OAuth/OTP-only) and phone-based accounts:
- `email`: `Mapped[Optional[str]] = mapped_column(String(255), unique=True, index=True, nullable=True)` (Nullable for phone-only signups)
- `phone_number`: `Mapped[Optional[str]] = mapped_column(String(20), unique=True, index=True, nullable=True)` (E.164 format, e.g., `+919876543210`)
- `hashed_password`: `Mapped[Optional[str]] = mapped_column(String(255), nullable=True)` (Nullable for Google OAuth / OTP-only users)
- `google_sub`: `Mapped[Optional[str]] = mapped_column(String(255), unique=True, index=True, nullable=True)`
- `is_email_verified`: `Mapped[bool] = mapped_column(Boolean, default=False)`
- `is_phone_verified`: `Mapped[bool] = mapped_column(Boolean, default=False)`

### B. New `otp_codes` Table (`backend/app/models/otp.py`)
Store hashed, short-lived OTPs with brute-force attempt tracking:
- `id`: `Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)`
- `target`: `Mapped[str] = mapped_column(String(255), index=True)` (Normalized email address or E.164 phone number)
- `purpose`: `Mapped[str] = mapped_column(String(30), index=True)` (`"EMAIL_AUTH"`, `"PHONE_AUTH"`, `"PASSWORD_RESET"`)
- `code_hash`: `Mapped[str] = mapped_column(String(128))` (SHA-256 HMAC of the 6-digit OTP using `JWT_SECRET_KEY`)
- `attempts`: `Mapped[int] = mapped_column(Integer, default=0)` (Invalidate code if `attempts >= 5`)
- `expires_at`: `Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)` (TTL = 10 minutes)
- `is_used`: `Mapped[bool] = mapped_column(Boolean, default=False)`
- `created_at`: `Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())`

---

## 3. Security & Delivery Rules (`backend/app/services/otp_service.py`)
1. **Rate Limiting / Cooldown:** Reject new OTP requests for the same `(target, purpose)` if an active code was generated less than **60 seconds** ago (`429 Too Many Requests`).
2. **Cryptographic Generation:** Use `secrets.randbelow(900000) + 100000` for a 6-digit numeric OTP. Store only `hmac.new(secret, code, sha256).hexdigest()`.
3. **Pluggable Delivery Providers (`BackgroundTasks`):**
   - **Email Delivery:** Support SMTP (`aiosmtplib` / Gmail App Password) or Resend HTTP API (`RESEND_API_KEY`).
   - **SMS Delivery:** Support Twilio / Fast2SMS / MSG91 HTTP API via `httpx.AsyncClient`.
   - **Dev / Fallback Mode:** If `ENV == "development"` or SMS/Email API keys are empty, log the 6-digit OTP clearly in the server console so local testing works at zero cost.
4. **Auto-Username Generation on First OAuth / OTP Signup:**
   - If a new user signs up via Google, Email OTP, or Phone OTP without specifying a `username`, auto-generate a unique slugified username (e.g., from the email prefix or `learner_<random_6_hex>`) and allow them to customize it later.

---

## 4. API Endpoints (`backend/app/api/v1/auth.py`)
1. `POST /api/v1/auth/google`
   - **Payload:** `{ "id_token": "string" }`
   - **Logic:** Verify Google `id_token` via `google-auth` (`id_token.verify_oauth2_token`) or Google's tokeninfo endpoint against `GOOGLE_CLIENT_ID`. Find user by `google_sub` or `email` (linking `google_sub` if email matches), or create a new user with `is_email_verified=True`. Return `{ access_token, refresh_token, user, is_new_user }`.
2. `POST /api/v1/auth/otp/send`
   - **Payload:** `{ "target": "user@example.com | +919876543210", "channel": "email | phone", "purpose": "EMAIL_AUTH | PHONE_AUTH | PASSWORD_RESET" }`
   - **Logic:** Validate format, enforce 60s cooldown, invalidate previous unused OTPs for `(target, purpose)`, store hashed OTP, dispatch via `BackgroundTasks`, return `{ "message": "OTP sent", "expires_in": 600 }`.
3. `POST /api/v1/auth/otp/verify`
   - **Payload:** `{ "target": "string", "code": "123456", "purpose": "EMAIL_AUTH | PHONE_AUTH", "username": "optional_for_signup" }`
   - **Logic:** Verify hash, check `expires_at` and `attempts < 5`. Mark `is_used = True`. Find or create user, set `is_email_verified=True` or `is_phone_verified=True`, and return `{ access_token, refresh_token, user, is_new_user }`.
4. `POST /api/v1/auth/password/forgot`
   - **Payload:** `{ "target": "user@example.com | +919876543210" }`
   - **Logic:** Look up user by email or phone. If found, generate and send a `"PASSWORD_RESET"` OTP via `BackgroundTasks`. Always return `200 OK` (prevent user enumeration).
5. `POST /api/v1/auth/password/reset`
   - **Payload:** `{ "target": "string", "code": "123456", "new_password": "string" }`
   - **Logic:** Verify the `"PASSWORD_RESET"` OTP, hash `new_password` using `pwdlib[argon2]`, update `user.hashed_password`, mark OTP used, and return `200 OK`. -->


   # Streamlined Authentication & 2-Step Email OTP Specification (`backend/` & `web_app/`)

## 1. Strict Cleanup & Redundancy Rules
- **Scrap Phone/SMS & Passwordless OTP:** Remove all phone number (`phone_number`, `is_phone_verified`, `SMS_API_KEY`) fields, SMS services, and passwordless OTP login tabs.
- **No Extra/Redundant Files:** Keep all auth routes inside `backend/app/api/v1/auth.py`, schemas in `backend/app/schemas/auth.py`, and OTP helpers in `backend/app/services/otp_service.py`. Do NOT create duplicate routers or unused helper files.

---

## 2. Core Authentication Flows

### Flow 1: Sign Up (`/register`)
Users can create an account via **Google OAuth** OR **Email + Username + Password + Email OTP**:
1. **Uniqueness Check:** An email or username already registered in the `users` table (whether via Google or Email/Password) **cannot be reused**. Return `409 Conflict` ("Email or username already registered") immediately.
2. **Step 1 (`POST /api/v1/auth/register/init`):**
   - Input: `{ "email": "...", "username": "...", "password": "..." }`.
   - Validate uniqueness in `users`. Hash the password with `pwdlib[argon2]`[cite: 1].
   - Store the pending registration payload (`username`, `hashed_password`) inside the `otp_codes` table (`metadata_json` column) alongside the hashed 6-digit OTP (`purpose = "REGISTER"`), and send the OTP to the user's email.
   - **Account is NOT created in `users` yet** until the OTP is verified.
3. **Step 2 (`POST /api/v1/auth/register/verify`):**
   - Input: `{ "email": "...", "code": "123456" }`.
   - Verify the OTP hash, expiry (10 mins), and attempts (< 5).
   - Re-verify email/username uniqueness, insert the new `User` row into `users`, mark the OTP as used, and return `{ access_token, refresh_token, user }`.

### Flow 2: Sign In (`/login`)
Users can sign in via **Google OAuth** OR **Email/Username + Password + Mandatory 2FA Email OTP**:
1. **Step 1 (`POST /api/v1/auth/login/init`):**
   - Input: `{ "identifier": "email_or_username", "password": "..." }`.
   - Look up user by `email` or `username`. Verify `hashed_password` using `pwdlib[argon2]`[cite: 1]. (If the account was created via Google OAuth and has no password set, return `400 Bad Request` instructing them to sign in with Google or use Forgot Password to set a password).
   - Generate a 6-digit Email OTP (`purpose = "LOGIN_2FA"`), send it to `user.email`, and return `{ "otp_required": true, "email": user.email, "message": "Verification code sent to your email" }`. **Do NOT issue JWT tokens yet.**
2. **Step 2 (`POST /api/v1/auth/login/verify`):**
   - Input: `{ "email": "...", "code": "123456" }`.
   - Verify the `"LOGIN_2FA"` OTP for `email`.
   - Only after valid OTP verification, issue `{ access_token, refresh_token, user }`.

### Flow 3: Google OAuth (`POST /api/v1/auth/google`)
- Input: `{ "id_token": "..." }`.
- Verify Google `id_token` against `GOOGLE_CLIENT_ID`.
- **Sign-In / Sign-Up Rule:**
  - If a user with `email` already exists in `users`, sign them in (linking `google_sub` if not yet linked) and return `{ access_token, refresh_token, user }`.
  - If no user with `email` exists, create the `User` account (`email`, `google_sub`, unique auto-generated `username`, `hashed_password = None`) and return `{ access_token, refresh_token, user }`.

### Flow 4: Forgot & Reset Password (`/forgot-password`)
1. **Step 1 (`POST /api/v1/auth/password/forgot`):**
   - Input: `{ "email": "..." }`.
   - If a user with `email` exists, generate a 6-digit OTP (`purpose = "PASSWORD_RESET"`) and send it to `email`. Always return `200 OK`.
2. **Step 2 (`POST /api/v1/auth/password/reset`):**
   - Input: `{ "email": "...", "code": "123456", "new_password": "..." }`.
   - Verify the `"PASSWORD_RESET"` OTP, hash `new_password` with `pwdlib[argon2]`, update `user.hashed_password`, mark OTP used, and return `200 OK`[cite: 1].

---

## 3. Database Schema (`users` & `otp_codes`)
- **`users` table (`backend/app/models/user.py`):**
  - `email`: `Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)`
  - `username`: `Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)`
  - `hashed_password`: `Mapped[Optional[str]] = mapped_column(String(255), nullable=True)` (Nullable only for Google OAuth signups)
  - `google_sub`: `Mapped[Optional[str]] = mapped_column(String(255), unique=True, index=True, nullable=True)`
- **`otp_codes` table (`backend/app/models/otp.py`):**
  - `id`: `Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)`
  - `email`: `Mapped[str] = mapped_column(String(255), index=True, nullable=False)`
  - `purpose`: `Mapped[str] = mapped_column(String(30), index=True, nullable=False)` (`"REGISTER"`, `"LOGIN_2FA"`, `"PASSWORD_RESET"`)
  - `code_hash`: `Mapped[str] = mapped_column(String(128), nullable=False)`
  - `metadata_json`: `Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)` (Stores `{ "username": "...", "hashed_password": "..." }` during `"REGISTER"`)
  - `attempts`: `Mapped[int] = mapped_column(Integer, default=0)`
  - `expires_at`: `Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)`
  - `is_used`: `Mapped[bool] = mapped_column(Boolean, default=False)`
  - `created_at`: `Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())`