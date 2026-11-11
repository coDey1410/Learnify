# Learnify Web Application Architecture (`web_app/`)

## 1. Purpose & Monorepo Position
The `web_app/` directory contains the dedicated Next.js web client for Learnify, operating alongside `backend/` (FastAPI) and `mobile_apps/` (Flutter). 
- **Primary Goals:** 
  1. SEO-optimized, server-rendered public profiles (`/u/[username]`) and Markdown articles (`/p/[slug]`) with native OpenGraph metadata.
  2. Full desktop & mobile-web productivity interface for daily private learning logs and split-screen Markdown post publishing.

## 2. Tech Stack
- **Framework:** Next.js 14+ (App Router), React 18+, TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS, `lucide-react` icons, `clsx`, `tailwind-merge`
- **Data Fetching & State:** 
  - Server Components (`fetch` against FastAPI for public SSR routes `/u/[username]` and `/p/[slug]`)
  - `@tanstack/react-query` (Client-side mutations, optimistic likes, cursor-paginated comments, and dashboard filtering)
- **HTTP Client:** `axios` or typed `fetch` wrapper with automatic JWT Bearer header injection and `401` token refresh interceptor
- **Markdown Engine:** `react-markdown` + `remark-gfm` + `rehype-highlight` (code syntax highlighting)
- **Forms & Validation:** `react-hook-form` + `zod` (mirroring FastAPI Pydantic v2 schemas)

## 3. Monorepo Directory Layout
```text
learnify/
├── .context/
│   ├── backend_architecture.md
│   ├── api_contract.md
│   ├── database_schema.md
│   └── web_architecture.md
├── .antigravityrules
├── backend/                  # FastAPI + SQLAlchemy 2.0 + PostgreSQL 16
├── mobile_apps/              # Flutter (iOS / Android)
└── web_app/                  # Next.js App Router Web Client
    ├── src/
    │   ├── app/
    │   │   ├── (auth)/
    │   │   │   ├── login/page.tsx
    │   │   │   └── register/page.tsx
    │   │   ├── (protected)/
    │   │   │   ├── dashboard/page.tsx      # Private logs, streak stats, topic management
    │   │   │   └── compose/page.tsx        # Split-pane Markdown editor + 1-click log promotion
    │   │   ├── u/
    │   │   │   └── [username]/page.tsx     # SSR Public Profile + 365-Day Heatmap
    │   │   ├── p/
    │   │   │   └── [slug]/page.tsx         # SSR Public Post Reader + OpenGraph Metadata
    │   │   ├── layout.tsx
    │   │   └── page.tsx                    # Landing / Discovery page
    │   ├── components/
    │   │   ├── heatmap/
    │   │   │   └── GithubHeatmapGrid.tsx   # 52x7 CSS Grid / SVG activity heatmap
    │   │   ├── logs/
    │   │   │   ├── LogEntryModal.tsx       # Today / Yesterday grace window selector
    │   │   │   └── LogCard.tsx             # Includes "Promote to Public Post" button
    │   │   ├── posts/
    │   │   │   ├── MarkdownEditor.tsx
    │   │   │   ├── MarkdownRenderer.tsx
    │   │   │   ├── LikeButton.tsx          # Optimistic UI updates
    │   │   │   └── CommentSection.tsx      # Cursor-based pagination
    │   │   └── topics/
    │   │       └── TopicFilterChips.tsx
    │   ├── lib/
    │   │   ├── api-client.ts               # Axios instance + JWT interceptor
    │   │   ├── auth.ts                     # Token storage & session helpers
    │   │   └── utils.ts
    │   └── types/
    │       └── api.ts                      # TypeScript interfaces matching `.context/api_contract.md`
    ├── public/
    ├── next.config.mjs
    ├── tailwind.config.ts
    └── tsconfig.json