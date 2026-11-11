# Learnify Web Client: TypeScript Contracts & Component Specifications (`web_app/`)

## 1. Environment Variables (`web_app/.env.local`)
```env
# Used by Browser Client Components (Axios / React Query)
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1

# Used by Next.js Server Components (SSR fetch inside Docker or local host)
INTERNAL_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## 2. Post & Moderation TypeScript Contracts (`web_app/src/types/api.ts`)
```typescript
export type ModerationStatus = "UNDER_REVIEW" | "PUBLISHED" | "NEEDS_REVISION";

export interface ReviewFeedback {
  violated_criteria: string[];
  summary: string;
  actionable_fixes: string[];
  reviewed_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  author_username: string;
  topic_id: string;
  topic?: Topic;
  source_log_id: string | null;
  slug: string;
  title: string;
  content_markdown: string;
  likes_count: number;
  comments_count: number;
  is_liked_by_me?: boolean;
  moderation_status: ModerationStatus;
  review_feedback: ReviewFeedback | null;
  published_date: string;
  created_at: string;
}
```
```

## 2. Post & Moderation TypeScript Contracts (`web_app/src/types/api.ts`)
```typescript
export type ModerationStatus = "UNDER_REVIEW" | "PUBLISHED" | "NEEDS_REVISION";

export interface ReviewFeedback {
  violated_criteria: string[];
  summary: string;
  actionable_fixes: string[];
  reviewed_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  author_username: string;
  topic_id: string;
  topic?: Topic;
  source_log_id: string | null;
  slug: string;
  title: string;
  content_markdown: string;
  likes_count: number;
  comments_count: number;
  is_liked_by_me?: boolean;
  moderation_status: ModerationStatus;
  review_feedback: ReviewFeedback | null;
  published_date: string;
  created_at: string;
}
```
