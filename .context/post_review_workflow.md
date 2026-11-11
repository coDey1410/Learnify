# Automated Post Review & Revision Workflow (`backend/` & `web_app/`)

## 1. Objective
Asynchronous background quality review for public Markdown posts. Posts are evaluated in the background via FastAPI `BackgroundTasks`. If flagged, the author receives constructive feedback on what to fix and can edit and resubmit until the post passes and becomes public.

## 2. Database Schema Updates (`posts` table)
Add the following columns to the `Post` SQLAlchemy 2.0 model (`backend/app/models/post.py`):
- `moderation_status`: `Mapped[str] = mapped_column(String(20), default="UNDER_REVIEW", index=True)`
  - Values: `"UNDER_REVIEW"`, `"PUBLISHED"`, `"NEEDS_REVISION"`
- `review_feedback`: `Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)`
  - Structure when flagged:
    ```json
    {
      "violated_criteria": ["SUBSTANTIVE_LEARNING", "TOPIC_COHERENCE"],
      "summary": "Your post is a bit too brief and doesn't explain the core concept.",
      "actionable_fixes": [
        "Expand your notes with a concrete code example or key takeaway from your session.",
        "Ensure the body text directly addresses the topic 'Async SQLAlchemy'."
      ],
      "reviewed_at": "2026-11-11T14:30:00Z"
    }
    ```
- `is_counted_in_heatmap`: `Mapped[bool] = mapped_column(Boolean, default=False)`
  - Ensures a post only increments `daily_activity_heatmap.public_posts_count` and `topics.total_posts_count` **once** (the first time it transitions to `"PUBLISHED"`).

## 3. Visibility & Privacy Rules
- **Public Readers (`GET /api/v1/posts`, `GET /api/v1/profiles/{username}`):**
  - Only return posts where `moderation_status == "PUBLISHED"`.
  - Strip `review_feedback` from public list payloads.
- **Author Authenticated View (`GET /api/v1/posts/me`, `GET /api/v1/posts/{slug}` when `current_user.id == post.user_id`):**
  - Return all of the author's posts (`"UNDER_REVIEW"`, `"NEEDS_REVISION"`, `"PUBLISHED"`) including `moderation_status` and `review_feedback`.

## 4. Review Criteria & Constructive AI System Prompt
Call `gemini-2.5-flash` (or `gpt-4o-mini`) with `response_mime_type="application/json"` and `temperature=0.1`:

```text
You are an automated editorial reviewer for Learnify, a technical and academic knowledge-sharing network.
Evaluate the user's submitted Markdown post (Title, Topic, Content) against these 5 publishing criteria:

1. SUBSTANTIVE_LEARNING: Must contain genuine educational notes, explanations, examples, or insights (minimum ~50 words or a clear code/concept breakdown). Reject 1-line status updates (e.g., "studied today", "done") or gibberish.
2. TOPIC_COHERENCE: The Markdown body must align with the Title and selected Topic.
3. CREDENTIAL_SAFETY: Must NOT contain live API keys, raw .env secrets, passwords, or private keys.
4. ORIGINAL_AND_CLEAN: No spam, affiliate link farming, or promotional copy.
5. SAFETY: No hate speech, harassment, NSFW content, or personal private data.

If the post fails any criterion, provide polite, specific, and actionable feedback telling the author exactly what to add, remove, or fix so they can republish.

Return strictly valid JSON matching this schema:
{
  "passed": boolean,
  "violated_criteria": ["SUBSTANTIVE_LEARNING" | "TOPIC_COHERENCE" | "CREDENTIAL_SAFETY" | "ORIGINAL_AND_CLEAN" | "SAFETY"],
  "summary": "1-sentence constructive overview of why the post needs revision (empty string if passed)",
  "actionable_fixes": ["specific bullet point 1 on how to fix the post", "bullet point 2"]
}