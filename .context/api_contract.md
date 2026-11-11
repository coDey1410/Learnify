# REST API Specification (`/api/v1`)

## 1. Auth (`/api/v1/auth`)
- `POST /register` -> `{ username, email, password, display_name }` -> Returns JWT pair + `UserResponse`
- `POST /login` -> `{ email_or_username, password }` -> Returns `{ access_token, refresh_token, user }`
- `POST /refresh` -> `{ refresh_token }` -> Returns new `access_token`
- `GET /me` (Auth) -> Returns authenticated user's profile and streak stats.

## 2. Topics (`/api/v1/topics`) [Auth Required]
- `GET /` -> List all topics belonging to current user with `total_logs_count` and `total_posts_count`.
- `POST /` -> `{ name, color_hex }` -> Auto-generates `slug`.

## 3. Private Daily Learning Logs (`/api/v1/logs`) [Auth Required - Owner Only]
- `POST /` -> `{ topic_id, title, notes, duration_minutes, learned_date }`
  - *Validation:* `learned_date` must be `today` or `yesterday`.
  - *Side Effect:* Upserts `daily_activity_heatmap` (`private_logs_count + 1`) and updates user streak.
- `GET /dashboard` -> Query params: `?date=YYYY-MM-DD`
  - Returns `{ current_streak, longest_streak, today_minutes, today_logs_count, logs_by_topic: [...], private_heatmap_365: [...] }`.
- `DELETE /{log_id}` -> Deletes private log and decrements heatmap counter.

## 4. Public Posts & Writing (`/api/v1/posts`)
- `POST /` (Auth) -> `{ topic_id, source_log_id (optional), title, content_markdown, is_published }`
  - Generates unique URL slug (`{title-slug}-{short_hash}`).
  - *Side Effect:* If `is_published=true`, increments `daily_activity_heatmap.public_posts_count`.
- `GET /Slug/{slug}` (Public, Optional Auth) -> Returns post details, author info, topic badge, `likes_count`, `comments_count`, and `is_liked_by_me` boolean.
- `POST /{post_id}/like` (Auth) -> Idempotent toggle like/unlike. Returns `{ liked: bool, likes_count: int }`.
- `GET /{post_id}/comments` (Public) -> Cursor-paginated comments (`?cursor=...&limit=20`).
- `POST /{post_id}/comments` (Auth) -> `{ body }` -> Appends comment, increments `comments_count`.

## 5. Public GitHub-Style Profile (`/api/v1/profiles`) [Public, No Auth Required]
- `GET /{username}` -> Query params: `?topic_slug=optional&year=2026`
  - Returns:
    - `user`: `{ username, display_name, bio, avatar_url, current_streak, longest_streak }`
    - `topics`: List of user's public topics with post counts.
    - `heatmap`: Array of `{ date: "YYYY-MM-DD", count: int, level: 0..4 }` for the last 365 days (reflecting **only public posts**; if `topic_slug` is passed, dynamically filters `posts` by topic for the grid).
- `GET /{username}/posts` -> Query params: `?topic_slug=...&date=YYYY-MM-DD&cursor=...&limit=20`
  - Returns paginated public written posts matching the selected heatmap date or topic chip.

## 6. Shareable Link Preview (`/share`) [Public HTML Route]
- `GET /u/{username}` and `GET /p/{slug}`
  - Serves lightweight HTML containing OpenGraph tags (`og:title`, `og:description`, `og:url`) for link previews on X/LinkedIn/WhatsApp, and redirects or boots the Flutter Web / Mobile Deep Link.