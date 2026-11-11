import html

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import HTMLResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.post import Post
from app.models.user import User

router = APIRouter(prefix="/share", tags=["Share"])


@router.get(
    "/u/{username}",
    response_class=HTMLResponse,
    summary="Lightweight OpenGraph preview card for public user profiles",
)
async def share_profile(
    username: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> HTMLResponse:
    stmt = select(User).where(User.username == username.strip().lower())
    user = (await db.execute(stmt)).scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    title = html.escape(f"{user.display_name} (@{user.username}) | LearnLog")
    description = html.escape(
        user.bio if user.bio else f"Check out {user.display_name}'s daily learning streak and public knowledge graph on LearnLog."
    )
    url = html.escape(str(request.url))
    app_link = f"/u/{user.username}"

    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <!-- OpenGraph Metadata -->
    <meta property="og:type" content="profile">
    <meta property="og:title" content="{title}">
    <meta property="og:description" content="{description}">
    <meta property="og:url" content="{url}">
    <meta property="og:site_name" content="LearnLog">
    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="{title}">
    <meta name="twitter:description" content="{description}">
    <!-- Deep Link Auto-Redirect -->
    <meta http-equiv="refresh" content="2;url={app_link}">
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #0F172A;
            color: #F8FAFC;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
        }}
        .card {{
            background: #1E293B;
            border: 1px solid #334155;
            border-radius: 12px;
            padding: 32px;
            max-width: 480px;
            text-align: center;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
        }}
        h1 {{ margin: 0 0 8px; font-size: 1.5rem; color: #F1F5F9; }}
        p.subtitle {{ color: #10B981; font-weight: 600; margin-bottom: 16px; }}
        p.bio {{ color: #94A3B8; font-size: 0.95rem; line-height: 1.5; }}
        .btn {{
            display: inline-block;
            margin-top: 24px;
            padding: 10px 24px;
            background-color: #10B981;
            color: #042F2E;
            font-weight: bold;
            border-radius: 8px;
            text-decoration: none;
            transition: opacity 0.2s;
        }}
        .btn:hover {{ opacity: 0.9; }}
    </style>
</head>
<body>
    <div class="card">
        <h1>{html.escape(user.display_name)}</h1>
        <p class="subtitle">@{html.escape(user.username)} &bull; {user.current_streak} Day Streak 🔥</p>
        <p class="bio">{description}</p>
        <a class="btn" href="{app_link}">Open in LearnLog</a>
    </div>
</body>
</html>
"""
    return HTMLResponse(content=html_content)


@router.get(
    "/p/{slug}",
    response_class=HTMLResponse,
    summary="Lightweight OpenGraph preview card for public learning posts",
)
async def share_post(
    slug: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> HTMLResponse:
    stmt = (
        select(Post)
        .options(
            selectinload(Post.author),
            selectinload(Post.topic),
        )
        .where(
            Post.slug == slug,
            Post.is_published.is_(True),
        )
    )
    post = (await db.execute(stmt)).scalar_one_or_none()

    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    title = html.escape(f"{post.title} | {post.author.display_name} on LearnLog")
    snippet = html.escape(
        post.content_markdown[:160].replace("\n", " ").strip() + "..."
        if len(post.content_markdown) > 160
        else post.content_markdown.replace("\n", " ").strip()
    )
    url = html.escape(str(request.url))
    app_link = f"/p/{post.slug}"

    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <!-- OpenGraph Metadata -->
    <meta property="og:type" content="article">
    <meta property="og:title" content="{title}">
    <meta property="og:description" content="{snippet}">
    <meta property="og:url" content="{url}">
    <meta property="og:site_name" content="LearnLog">
    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{title}">
    <meta name="twitter:description" content="{snippet}">
    <!-- Deep Link Auto-Redirect -->
    <meta http-equiv="refresh" content="2;url={app_link}">
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #0F172A;
            color: #F8FAFC;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
        }}
        .card {{
            background: #1E293B;
            border: 1px solid #334155;
            border-radius: 12px;
            padding: 32px;
            max-width: 560px;
            text-align: left;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
        }}
        .badge {{
            display: inline-block;
            background: {html.escape(post.topic.color_hex)}22;
            color: {html.escape(post.topic.color_hex)};
            border: 1px solid {html.escape(post.topic.color_hex)}55;
            padding: 3px 10px;
            border-radius: 9999px;
            font-size: 0.8rem;
            font-weight: 600;
            margin-bottom: 12px;
        }}
        h1 {{ margin: 0 0 12px; font-size: 1.6rem; color: #F1F5F9; line-height: 1.3; }}
        p.author {{ color: #94A3B8; font-size: 0.9rem; margin-bottom: 16px; }}
        p.snippet {{ color: #CBD5E1; font-size: 1rem; line-height: 1.6; }}
        .btn {{
            display: inline-block;
            margin-top: 24px;
            padding: 10px 24px;
            background-color: #10B981;
            color: #042F2E;
            font-weight: bold;
            border-radius: 8px;
            text-decoration: none;
            transition: opacity 0.2s;
        }}
        .btn:hover {{ opacity: 0.9; }}
    </style>
</head>
<body>
    <div class="card">
        <span class="badge">{html.escape(post.topic.name)}</span>
        <h1>{html.escape(post.title)}</h1>
        <p class="author">By {html.escape(post.author.display_name)} (@{html.escape(post.author.username)}) &bull; {post.published_date}</p>
        <p class="snippet">{snippet}</p>
        <a class="btn" href="{app_link}">Read Full Post on LearnLog</a>
    </div>
</body>
</html>
"""
    return HTMLResponse(content=html_content)
