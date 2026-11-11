from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.post import Post
from app.models.topic import Topic
from app.models.user import User
from app.schemas.post import PostAuthorResponse, PostListItemResponse
from app.schemas.profile import (
    PaginatedPostsResponse,
    PublicProfileResponse,
    UserProfileResponse,
)
from app.schemas.topic import TopicResponse
from app.services import heatmap_service, streak_service

router = APIRouter(prefix="/profiles", tags=["Profiles"])


@router.get(
    "/{username}",
    response_model=PublicProfileResponse,
    summary="Get public profile, topics, and GitHub-style 365-day public heatmap",
)
async def get_public_profile(
    username: str,
    topic_slug: str | None = Query(default=None, description="Filter heatmap by topic"),
    year: int | None = Query(default=None, description="Target year"),
    db: AsyncSession = Depends(get_db),
) -> PublicProfileResponse:
    stmt = select(User).where(User.username == username.strip().lower())
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Validate streak freshness
    await streak_service.check_and_update_streak(db, user)
    await db.commit()

    # Fetch user's topics that have public posts
    topics_stmt = (
        select(Topic)
        .where(Topic.user_id == user.id)
        .order_by(Topic.total_posts_count.desc(), Topic.name.asc())
    )
    topics_result = await db.execute(topics_stmt)
    topics = topics_result.scalars().all()

    # Generate 365-day public heatmap (reflecting only public posts)
    heatmap = await heatmap_service.get_public_heatmap(
        db,
        user.id,
        topic_slug=topic_slug,
        year=year,
    )

    return PublicProfileResponse(
        user=UserProfileResponse(
            username=user.username,
            display_name=user.display_name,
            bio=user.bio,
            avatar_url=user.avatar_url,
            current_streak=user.current_streak,
            longest_streak=user.longest_streak,
        ),
        topics=[TopicResponse.model_validate(t) for t in topics],
        heatmap=heatmap,
    )


@router.get(
    "/{username}/posts",
    response_model=PaginatedPostsResponse,
    summary="Get public posts for a user, filtered by topic or date with cursor pagination",
)
async def get_user_public_posts(
    username: str,
    topic_slug: str | None = Query(default=None, description="Filter by topic slug"),
    filter_date: date | None = Query(default=None, alias="date", description="Filter by published date"),
    cursor: str | None = Query(default=None, description="Cursor in format date|datetime"),
    limit: int = Query(default=20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
) -> PaginatedPostsResponse:
    stmt_user = select(User).where(User.username == username.strip().lower())
    user = (await db.execute(stmt_user)).scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    stmt = (
        select(Post)
        .options(
            selectinload(Post.topic),
            selectinload(Post.author),
        )
        .where(
            Post.user_id == user.id,
            Post.is_published.is_(True),
            Post.moderation_status == "PUBLISHED",
        )
    )

    if topic_slug:
        stmt = stmt.join(Topic, Post.topic_id == Topic.id).where(Topic.slug == topic_slug)

    if filter_date:
        stmt = stmt.where(Post.published_date == filter_date)

    if cursor:
        try:
            cur_date_str, cur_created_str = cursor.split("|", 1)
            cur_date = date.fromisoformat(cur_date_str)
            cur_created = datetime.fromisoformat(cur_created_str)
            stmt = stmt.where(
                or_(
                    Post.published_date < cur_date,
                    and_(
                        Post.published_date == cur_date,
                        Post.created_at < cur_created,
                    ),
                )
            )
        except (ValueError, TypeError, IndexError):
            # Invalid cursor format; gracefully ignore and fetch first page
            pass

    stmt = stmt.order_by(
        Post.published_date.desc(),
        Post.created_at.desc(),
    ).limit(limit + 1)

    result = await db.execute(stmt)
    records = result.scalars().all()

    has_more = len(records) > limit
    items = records[:limit]
    next_cursor = (
        f"{items[-1].published_date.isoformat()}|{items[-1].created_at.isoformat()}"
        if has_more and items
        else None
    )

    post_items = [
        PostListItemResponse(
            id=p.id,
            slug=p.slug,
            title=p.title,
            content_snippet=(
                p.content_markdown[:160].replace("\n", " ").strip() + "..."
                if len(p.content_markdown) > 160
                else p.content_markdown.replace("\n", " ").strip()
            ),
            published_date=p.published_date,
            likes_count=p.likes_count,
            comments_count=p.comments_count,
            topic=TopicResponse.model_validate(p.topic),
            author=PostAuthorResponse.model_validate(p.author),
        )
        for p in items
    ]

    return PaginatedPostsResponse(
        items=post_items,
        next_cursor=next_cursor,
        has_more=has_more,
    )
