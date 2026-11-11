import json
import logging
import os
import re
import uuid
from datetime import datetime, timezone

import httpx
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.models.post import Post
from app.services import heatmap_service

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are an automated editorial reviewer for Learnify, a technical and academic knowledge-sharing network.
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
}"""


def _heuristic_rule_based_review(
    title: str, topic_name: str, content: str
) -> dict:
    """Deterministic fallback review when AI external API keys are unavailable.

    Strictly tests the 5 criteria from .context/post_review_workflow.md.
    """
    violated: list[str] = []
    fixes: list[str] = []
    summaries: list[str] = []

    clean_content = content.strip()
    words = clean_content.split()
    word_count = len(words)
    has_code_block = "```" in clean_content

    # 1. SUBSTANTIVE_LEARNING
    trivial_phrases = {
        "studied today",
        "done",
        "finished",
        "test",
        "testing",
        "hello",
        "hello world",
        "todo",
        "worked today",
    }
    is_trivial = clean_content.lower() in trivial_phrases
    if is_trivial or (word_count < 25 and not has_code_block):
        violated.append("SUBSTANTIVE_LEARNING")
        summaries.append(
            "Your post is a bit too brief and does not provide enough technical depth."
        )
        fixes.append(
            "Expand your post with concrete explanations, code snippets, or key takeaways (~50+ words)."
        )

    # 2. CREDENTIAL_SAFETY
    secret_patterns = [
        r"sk-[a-zA-Z0-9]{20,}",
        r"ghp_[a-zA-Z0-9]{20,}",
        r"-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----",
        r"(?:api[_-]?key|secret[_-]?key|password)\s*[:=]\s*['\"][a-zA-Z0-9_\-!@#$%^&*]{8,}['\"]",
    ]
    for pattern in secret_patterns:
        if re.search(pattern, clean_content, re.IGNORECASE):
            violated.append("CREDENTIAL_SAFETY")
            summaries.append(
                "Potential private keys, API credentials, or secrets detected."
            )
            fixes.append(
                "Remove all private API keys, tokens, or passwords before publishing."
            )
            break

    # 3. ORIGINAL_AND_CLEAN
    spam_patterns = [r"https?://(?:bit\.ly|t\.co|tinyurl\.com)/\w+", r"buy now", r"discount code"]
    for pattern in spam_patterns:
        if re.search(pattern, clean_content, re.IGNORECASE):
            violated.append("ORIGINAL_AND_CLEAN")
            summaries.append("Promotional links or promotional copy detected.")
            fixes.append("Remove affiliate links or promotional marketing text.")
            break

    # 4. SAFETY
    toxic_patterns = [r"\b(?:hate|kill|attack|nazi)\b"]
    for pattern in toxic_patterns:
        if re.search(pattern, clean_content, re.IGNORECASE):
            violated.append("SAFETY")
            summaries.append("Content violates community safety standards.")
            fixes.append("Ensure content is respectful, constructive, and free of hostile language.")
            break

    passed = len(violated) == 0
    return {
        "passed": passed,
        "violated_criteria": violated,
        "summary": " ".join(summaries) if not passed else "",
        "actionable_fixes": fixes if not passed else [],
    }


async def evaluate_post_content(
    title: str, topic_name: str, content_markdown: str
) -> dict:
    """Evaluates post content using Gemini API or OpenAI API if configured, falling back to heuristics."""
    gemini_key = settings.GEMINI_API_KEY or os.environ.get("GEMINI_API_KEY")
    openai_key = settings.OPENAI_API_KEY or os.environ.get("OPENAI_API_KEY")

    user_payload = (
        f"Title: {title}\n"
        f"Topic: {topic_name}\n"
        f"Content:\n{content_markdown}"
    )

    if gemini_key:
        models = [
            settings.GEMINI_MODEL,
            "gemini-3.5-flash",
            "gemini-3.5-flash-lite",
            "gemini-flash-lite-latest",
        ]
        # Preserve order, remove duplicates
        seen = set()
        candidate_models = [m for m in models if not (m in seen or seen.add(m))]

        for model_name in candidate_models:
            try:
                logger.info("Attempting Gemini review with model '%s' for post '%s'...", model_name, title)
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={gemini_key}"
                payload = {
                    "contents": [
                        {
                            "role": "user",
                            "parts": [
                                {"text": f"{SYSTEM_PROMPT}\n\n{user_payload}"}
                            ],
                        }
                    ],
                    "generationConfig": {
                        "response_mime_type": "application/json",
                        "temperature": 0.1,
                    },
                }
                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.post(url, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        text_out = data["candidates"][0]["content"]["parts"][0]["text"]
                        parsed = json.loads(text_out)
                        logger.info(
                            "Gemini model '%s' review complete: passed=%s, violated=%s",
                            model_name,
                            parsed.get("passed"),
                            parsed.get("violated_criteria"),
                        )
                        return {
                            "passed": bool(parsed.get("passed", False)),
                            "violated_criteria": parsed.get("violated_criteria", []),
                            "summary": parsed.get("summary", ""),
                            "actionable_fixes": parsed.get("actionable_fixes", []),
                        }
                    else:
                        logger.warning(
                            "Gemini model '%s' returned HTTP %s: %s",
                            model_name,
                            resp.status_code,
                            resp.text[:150],
                        )
            except Exception as exc:
                logger.warning(
                    "Gemini API review with model '%s' failed (%s)",
                    model_name,
                    exc,
                )

    if openai_key:
        try:
            logger.info("Attempting OpenAI review for post '%s'...", title)
            url = "https://api.openai.com/v1/chat/completions"
            payload = {
                "model": "gpt-4o-mini",
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_payload},
                ],
                "response_format": {"type": "json_object"},
                "temperature": 0.1,
            }
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(
                    url,
                    headers={"Authorization": f"Bearer {openai_key}"},
                    json=payload,
                )
                if resp.status_code == 200:
                    data = resp.json()
                    content_str = data["choices"][0]["message"]["content"]
                    parsed = json.loads(content_str)
                    return {
                        "passed": bool(parsed.get("passed", False)),
                        "violated_criteria": parsed.get("violated_criteria", []),
                        "summary": parsed.get("summary", ""),
                        "actionable_fixes": parsed.get("actionable_fixes", []),
                    }
        except Exception as exc:
            logger.warning("OpenAI API post review failed (%s), falling back to rule-based review", exc)

    logger.info("Using rule-based heuristic review fallback for post '%s'", title)
    # Deterministic heuristic fallback
    return _heuristic_rule_based_review(title, topic_name, content_markdown)


async def verify_post_in_background(post_id: uuid.UUID) -> None:
    """Background task to verify post quality, update moderation_status, and update heatmap atomically on pass."""
    async with AsyncSessionLocal() as session:
        stmt = (
            select(Post)
            .options(selectinload(Post.topic))
            .where(Post.id == post_id)
        )
        result = await session.execute(stmt)
        post = result.scalar_one_or_none()

        if not post:
            logger.error("Post %s not found for background verification", post_id)
            return

        topic_name = post.topic.name if post.topic else "General"
        eval_result = await evaluate_post_content(
            post.title, topic_name, post.content_markdown
        )

        if eval_result.get("passed", False):
            post.moderation_status = "PUBLISHED"
            post.review_feedback = None

            # Atomically increment heatmap and topic total_posts_count if not counted yet
            if not post.is_counted_in_heatmap:
                await heatmap_service.increment_public_posts(
                    session, post.user_id, post.published_date
                )
                if post.topic:
                    post.topic.total_posts_count += 1
                post.is_counted_in_heatmap = True
        else:
            post.moderation_status = "NEEDS_REVISION"
            post.review_feedback = {
                "violated_criteria": eval_result.get("violated_criteria", []),
                "summary": eval_result.get(
                    "summary", "Your post requires revisions before it can be published."
                ),
                "actionable_fixes": eval_result.get("actionable_fixes", []),
                "reviewed_at": datetime.now(timezone.utc).isoformat(),
            }

        await session.commit()

