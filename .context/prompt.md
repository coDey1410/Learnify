# Role & Objective
You are a Staff Full-Stack Flutter & Backend Engineer. Build the **LearnLog** application based on `@project_spec.md`, `@database_schema.md`, and `@.antigravityrules`.

We are building a clean, production-ready MVP designed for 10,000 MAU and 1,000 DAU. Keep the implementation modular, strongly typed, and free of over-engineered abstractions.

## Phase-by-Phase Execution Plan
Execute the project in the following sequential steps. Pause after completing each phase so I can review before moving to the next.

### Phase 1: Project Scaffolding & Core Infrastructure
1. Initialize the Flutter project structure using a feature-first layout:
   - `lib/core/` (theme, router, supabase/api client, error handling, utilities)
   - `lib/features/auth/`
   - `lib/features/topics/`
   - `lib/features/daily_logs/`
   - `lib/features/posts/`
   - `lib/features/profile_heatmap/`
   - `lib/features/social/`
2. Generate `pubspec.yaml` with minimal, battle-tested dependencies (`flutter_riverpod`, `go_router`, `supabase_flutter` or `dio`, `flutter_markdown`, `share_plus`, `intl`).
3. Implement `go_router` configuration supporting authenticated routes and public deep-link routes (`/u/:username` and `/p/:slug`).

### Phase 2: Backend SQL Migrations & Triggers
1. Write the complete SQL migration script (`supabase/migrations/001_init.sql`) containing the tables and indexes from `@database_schema.md`.
2. Add PostgreSQL triggers to automatically:
   - Increment/decrement `daily_activity_heatmap.private_logs_count` when a row in `learning_logs` is inserted/deleted.
   - Increment/decrement `daily_activity_heatmap.public_posts_count` when a published row in `posts` is inserted/deleted.
   - Increment/decrement `posts.likes_count` and `posts.comments_count` on like/comment changes.
3. Add Row Level Security (RLS) policies:
   - `learning_logs`: Strictly readable/writable ONLY by `auth.uid() = user_id`.
   - `posts`: Readable by everyone where `is_published = true`; writable only by owner.
   - `daily_activity_heatmap`: Publicly readable (`public_posts_count`), owner readable (`private_logs_count`).

### Phase 3: Private Learning Dashboard & Manual Logging
1. Build the `TopicRepository` and UI to create/select color-coded topics.
2. Build the `LearningLogRepository` and "Log Today's Learning" bottom sheet/screen (Topic selector, title, duration in minutes, private notes, date picker restricted to Today/Yesterday).
3. Build the Private Dashboard screen showing:
   - Current learning streak & today's total minutes/entries.
   - Today's logged items grouped by topic.
   - A "Promote to Public Post" action button on each log entry.

### Phase 4: Public Post Editor & GitHub-Style Heatmap Profile
1. Build the Markdown Post Composer (`features/posts/presentation/post_editor_screen.dart`) with edit/preview tabs and topic tagging.
2. Build a custom, zero-bloat `ContributionHeatmapGrid` widget (52 weeks x 7 days scrollable grid) mapped to `daily_activity_heatmap` data.
3. Build the Public Profile screen (`/u/:username`):
   - Displays user bio, streak badge, topic filter chips, and the GitHub-style heatmap (reflecting public posts only).
   - Clicking a heatmap cell filters the public posts list to that date.
   - Clicking a Topic chip filters the public posts list by topic.

### Phase 5: Social Interactions & Deep Link Sharing
1. Build the Public Post Detail screen (`/p/:slug`) rendering Markdown content.
2. Implement optimistic Like toggling and paginated Comments section.
3. Implement a "Share Link" button using `share_plus` and clipboard copy that generates the canonical URL for any public post or user profile.

---
**Start now with Phase 1 and Phase 2.** Output the folder tree, `pubspec.yaml`, the complete SQL migration with triggers and RLS policies, and the core router setup.