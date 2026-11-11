# Web App Phased Implementation Plan (`web_app/`)

## Phase W1: Scaffold, Types & API Client
1. Initialize Next.js TypeScript project in `web_app/`.
2. Create `src/types/api.ts` strictly matching all Pydantic schemas in `.context/api_contract.md` (`User`, `Topic`, `LearningLog`, `Post`, `HeatmapDay`, `Comment`).
3. Build `src/lib/api-client.ts` pointing to `NEXT_PUBLIC_API_URL` (`http://localhost:8000/api/v1`) with JWT bearer injection.
4. Ensure FastAPI `backend/app/main.py` CORS middleware permits `http://localhost:3000`.

## Phase W2: Auth & Private Learning Dashboard (`/dashboard`)
1. Implement `/login` and `/register` pages with `react-hook-form` + `zod`.
2. Build `/dashboard` displaying current streak, longest streak, topic creation modal, and daily private log list.
3. Build `LogEntryModal` supporting custom topics, duration in minutes, notes, and the `today` / `yesterday` grace window toggle.

## Phase W3: Markdown Composer & 1-Click Promotion (`/compose`)
1. Build split-pane Markdown composer (`/compose`) with live preview (`react-markdown`).
2. Wire "Promote to Public Post" from `/dashboard` log items to `/compose?source_log_id={id}`, binding `source_log_id` in the `POST /api/v1/posts` payload.

## Phase W4: Public Profile & 365-Day Heatmap (`/u/[username]`)
1. Implement SSR profile header, streak badges, and `TopicFilterChips`.
2. Build `GithubHeatmapGrid.tsx` rendering 365 days of activity with hover tooltips (`{count} activities on {date}`).
3. Connect topic filter chips to filter both the heatmap and the user's published post list.

## Phase W5: Public Post Reader & Social Engagement (`/p/[slug]`)
1. Build SSR post reader with `generateMetadata` for OpenGraph previews.
2. Add `LikeButton` with optimistic counter increments via React Query.
3. Add `CommentSection` with cursor-based pagination (`next_cursor`) and shareable link copy button.
