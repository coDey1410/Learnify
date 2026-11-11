import secrets
import uuid
from datetime import date, datetime

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.deps import get_current_user, get_optional_user
from app.core.utils import slugify
from app.models.learning_log import LearningLog
from app.models.post import Post
from app.models.social import PostComment, PostLike
from app.models.topic import Topic
from app.models.user import User
from app.schemas.comment import (
    CommentCreateRequest,
    CommentResponse,
    PaginatedCommentsResponse,
)
from app.schemas.post import (
    LikeToggleResponse,
    PostAuthorResponse,
    PostCreateRequest,
    PostDetailResponse,
    PostListItemResponse,
    PostUpdateRequest,
)
from app.schemas.profile import PaginatedPostsResponse
from app.schemas.topic import TopicResponse
from app.services.content_verifier import verify_post_in_background

router = APIRouter(prefix="/posts", tags=["Posts"])


@router.get(
    "/",
    response_model=PaginatedPostsResponse,
    summary="Get global discovery feed of published public posts across all users",
)
async def list_public_posts(
    topic_slug: str | None = Query(default=None, description="Filter by topic slug"),
    cursor: str | None = Query(default=None, description="Timestamp cursor"),
    limit: int = Query(default=20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
) -> PaginatedPostsResponse:
    stmt = (
        select(Post)
        .options(
            selectinload(Post.author),
            selectinload(Post.topic),
        )
        .where(
            Post.is_published.is_(True),
            Post.moderation_status == "PUBLISHED",
        )
    )
    if topic_slug:
        stmt = stmt.join(Post.topic).where(Topic.slug == topic_slug)

    if cursor:
        try:
            cursor_dt = datetime.fromisoformat(cursor)
            stmt = stmt.where(Post.created_at < cursor_dt)
        except ValueError:
            pass

    stmt = stmt.order_by(Post.created_at.desc()).limit(limit + 1)
    result = await db.execute(stmt)
    records = result.scalars().all()

    has_more = len(records) > limit
    items = records[:limit]
    next_cursor = items[-1].created_at.isoformat() if has_more and items else None

    return PaginatedPostsResponse(
        items=[
            PostListItemResponse(
                id=p.id,
                slug=p.slug,
                title=p.title,
                content_snippet=p.content_markdown[:180].strip(),
                published_date=p.published_date,
                moderation_status=p.moderation_status,
                review_feedback=None,
                likes_count=p.likes_count,
                comments_count=p.comments_count,
                topic=TopicResponse.model_validate(p.topic),
                author=PostAuthorResponse.model_validate(p.author),
            )
            for p in items
        ],
        next_cursor=next_cursor,
        has_more=has_more,
    )


@router.get(
    "/me",
    response_model=list[PostDetailResponse],
    summary="Get all posts for the current authenticated user across all moderation statuses",
)
async def get_my_posts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[PostDetailResponse]:
    stmt = (
        select(Post)
        .options(
            selectinload(Post.author),
            selectinload(Post.topic),
        )
        .where(Post.user_id == current_user.id)
        .order_by(Post.created_at.desc())
    )
    result = await db.execute(stmt)
    posts = result.scalars().all()
    return [
        PostDetailResponse(
            id=p.id,
            user_id=p.user_id,
            topic_id=p.topic_id,
            source_log_id=p.source_log_id,
            slug=p.slug,
            title=p.title,
            content_markdown=p.content_markdown,
            is_published=p.is_published,
            moderation_status=p.moderation_status,
            review_feedback=p.review_feedback,
            likes_count=p.likes_count,
            comments_count=p.comments_count,
            published_date=p.published_date,
            created_at=p.created_at,
            updated_at=p.updated_at,
            author=PostAuthorResponse.model_validate(p.author),
            topic=TopicResponse.model_validate(p.topic),
            is_liked_by_me=False,
        )
        for p in posts
    ]


@router.get(
    "/id/{post_id}",
    response_model=PostDetailResponse,
    summary="Get post details by ID with author moderation visibility rules",
)
async def get_post_by_id(
    post_id: uuid.UUID,
    optional_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
) -> PostDetailResponse:
    stmt = (
        select(Post)
        .options(
            selectinload(Post.author),
            selectinload(Post.topic),
        )
        .where(Post.id == post_id)
    )
    result = await db.execute(stmt)
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    is_author = optional_user is not None and optional_user.id == post.user_id
    if post.moderation_status != "PUBLISHED" and not is_author:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    if not post.is_published and not is_author:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    is_liked = False
    if optional_user:
        like_stmt = select(PostLike).where(
            PostLike.post_id == post.id,
            PostLike.user_id == optional_user.id,
        )
        like_record = (await db.execute(like_stmt)).scalar_one_or_none()
        is_liked = like_record is not None

    return PostDetailResponse(
        id=post.id,
        user_id=post.user_id,
        topic_id=post.topic_id,
        source_log_id=post.source_log_id,
        slug=post.slug,
        title=post.title,
        content_markdown=post.content_markdown,
        is_published=post.is_published,
        moderation_status=post.moderation_status,
        review_feedback=post.review_feedback if is_author else None,
        likes_count=post.likes_count,
        comments_count=post.comments_count,
        published_date=post.published_date,
        created_at=post.created_at,
        updated_at=post.updated_at,
        author=PostAuthorResponse.model_validate(post.author),
        topic=TopicResponse.model_validate(post.topic),
        is_liked_by_me=is_liked,
    )


@router.post(
    "/",
    response_model=PostDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new post and trigger asynchronous AI review",
)
async def create_post(
    data: PostCreateRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PostDetailResponse:
    # Validate topic
    topic = await db.get(Topic, data.topic_id)
    if not topic or topic.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Topic not found",
        )

    # Optional source learning log verification
    if data.source_log_id:
        source_log = await db.get(LearningLog, data.source_log_id)
        if not source_log or source_log.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Source learning log not found",
            )

    # Generate unique slug: {title-slug}-{short_hash}
    base_slug = slugify(data.title)[:160]
    if not base_slug:
        base_slug = "post"

    while True:
        short_hash = secrets.token_hex(4)
        slug = f"{base_slug}-{short_hash}"
        existing = await db.execute(select(Post).where(Post.slug == slug))
        if not existing.scalar_one_or_none():
            break

    today = date.today()
    post = Post(
        user_id=current_user.id,
        topic_id=data.topic_id,
        source_log_id=data.source_log_id,
        slug=slug,
        title=data.title.strip(),
        content_markdown=data.content_markdown,
        is_published=data.is_published,
        moderation_status="UNDER_REVIEW",
        review_feedback=None,
        is_counted_in_heatmap=False,
        published_date=today,
    )
    db.add(post)
    await db.commit()
    await db.refresh(post)

    # Trigger asynchronous background verification
    background_tasks.add_task(verify_post_in_background, post.id)

    return PostDetailResponse(
        id=post.id,
        user_id=post.user_id,
        topic_id=post.topic_id,
        source_log_id=post.source_log_id,
        slug=post.slug,
        title=post.title,
        content_markdown=post.content_markdown,
        is_published=post.is_published,
        moderation_status=post.moderation_status,
        review_feedback=post.review_feedback,
        likes_count=post.likes_count,
        comments_count=post.comments_count,
        published_date=post.published_date,
        created_at=post.created_at,
        updated_at=post.updated_at,
        author=PostAuthorResponse.model_validate(current_user),
        topic=TopicResponse.model_validate(topic),
        is_liked_by_me=False,
    )


@router.put(
    "/{post_id}",
    response_model=PostDetailResponse,
    summary="Update and resubmit a flagged or existing post for re-review",
)
async def update_post(
    post_id: uuid.UUID,
    data: PostUpdateRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PostDetailResponse:
    stmt = (
        select(Post)
        .options(
            selectinload(Post.author),
            selectinload(Post.topic),
        )
        .where(
            Post.id == post_id,
            Post.user_id == current_user.id,
        )
    )
    result = await db.execute(stmt)
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    # Validate topic
    topic = await db.get(Topic, data.topic_id)
    if not topic or topic.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Topic not found",
        )

    # Update content and reset review state
    post.title = data.title.strip()
    post.topic_id = data.topic_id
    post.content_markdown = data.content_markdown
    post.moderation_status = "UNDER_REVIEW"
    post.review_feedback = None

    await db.commit()
    await db.refresh(post)

    # Re-trigger asynchronous background verification
    background_tasks.add_task(verify_post_in_background, post.id)

    return PostDetailResponse(
        id=post.id,
        user_id=post.user_id,
        topic_id=post.topic_id,
        source_log_id=post.source_log_id,
        slug=post.slug,
        title=post.title,
        content_markdown=post.content_markdown,
        is_published=post.is_published,
        moderation_status=post.moderation_status,
        review_feedback=post.review_feedback,
        likes_count=post.likes_count,
        comments_count=post.comments_count,
        published_date=post.published_date,
        created_at=post.created_at,
        updated_at=post.updated_at,
        author=PostAuthorResponse.model_validate(post.author),
        topic=TopicResponse.model_validate(topic),
        is_liked_by_me=False,
    )


@router.get(
    "/slug/{slug}",
    response_model=PostDetailResponse,
    summary="Get post details by URL slug with moderation privacy enforcement",
)
async def get_post_by_slug(
    slug: str,
    optional_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
) -> PostDetailResponse:
    stmt = (
        select(Post)
        .options(
            selectinload(Post.author),
            selectinload(Post.topic),
        )
        .where(Post.slug == slug)
    )
    result = await db.execute(stmt)
    post = result.scalar_one_or_none()

    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    is_author = optional_user is not None and optional_user.id == post.user_id

    # If post is not published yet, only author can view it
    if post.moderation_status != "PUBLISHED" and not is_author:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    # If post is unpublished draft, only author can view it
    if not post.is_published and not is_author:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    is_liked = False
    if optional_user:
        like_stmt = select(PostLike).where(
            PostLike.post_id == post.id,
            PostLike.user_id == optional_user.id,
        )
        like_record = (await db.execute(like_stmt)).scalar_one_or_none()
        is_liked = like_record is not None

    return PostDetailResponse(
        id=post.id,
        user_id=post.user_id,
        topic_id=post.topic_id,
        source_log_id=post.source_log_id,
        slug=post.slug,
        title=post.title,
        content_markdown=post.content_markdown,
        is_published=post.is_published,
        moderation_status=post.moderation_status,
        review_feedback=post.review_feedback if is_author else None,
        likes_count=post.likes_count,
        comments_count=post.comments_count,
        published_date=post.published_date,
        created_at=post.created_at,
        updated_at=post.updated_at,
        author=PostAuthorResponse.model_validate(post.author),
        topic=TopicResponse.model_validate(post.topic),
        is_liked_by_me=is_liked,
    )


@router.post(
    "/{post_id}/like",
    response_model=LikeToggleResponse,
    summary="Idempotently toggle like or unlike on a public post",
)
async def toggle_like(
    post_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LikeToggleResponse:
    post = await db.get(Post, post_id)
    if not post or not post.is_published or post.moderation_status != "PUBLISHED":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    # Check for existing like
    stmt = select(PostLike).where(
        PostLike.post_id == post_id,
        PostLike.user_id == current_user.id,
    )
    like = (await db.execute(stmt)).scalar_one_or_none()

    if like:
        await db.delete(like)
        post.likes_count = max(0, post.likes_count - 1)
        liked = False
    else:
        new_like = PostLike(post_id=post_id, user_id=current_user.id)
        db.add(new_like)
        post.likes_count += 1
        liked = True

    await db.commit()
    await db.refresh(post)

    return LikeToggleResponse(
        liked=liked,
        likes_count=post.likes_count,
    )


@router.get(
    "/{post_id}/comments",
    response_model=PaginatedCommentsResponse,
    summary="Get paginated comments for a post using cursor pagination",
)
async def get_comments(
    post_id: uuid.UUID,
    cursor: str | None = Query(default=None, description="ISO timestamp cursor"),
    limit: int = Query(default=50, ge=1, le=100),
    optional_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
) -> PaginatedCommentsResponse:
    post = await db.get(Post, post_id)
    is_author = optional_user is not None and post is not None and optional_user.id == post.user_id
    if not post or (post.moderation_status != "PUBLISHED" and not is_author):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    stmt = (
        select(PostComment)
        .options(selectinload(PostComment.user))
        .where(PostComment.post_id == post_id)
    )

    if cursor:
        try:
            cursor_dt = datetime.fromisoformat(cursor)
            stmt = stmt.where(PostComment.created_at > cursor_dt)
        except ValueError:
            pass

    stmt = stmt.order_by(PostComment.created_at.asc()).limit(limit + 1)
    result = await db.execute(stmt)
    records = result.scalars().all()

    has_more = len(records) > limit
    items = records[:limit]
    next_cursor = items[-1].created_at.isoformat() if has_more and items else None

    comment_responses = [
        CommentResponse(
            id=c.id,
            post_id=c.post_id,
            user_id=c.user_id,
            body=c.body,
            created_at=c.created_at,
            author=PostAuthorResponse.model_validate(c.user),
        )
        for c in items
    ]

    return PaginatedCommentsResponse(
        items=comment_responses,
        next_cursor=next_cursor,
        has_more=has_more,
    )


@router.post(
    "/{post_id}/comments",
    response_model=CommentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a comment to a public post",
)
async def add_comment(
    post_id: uuid.UUID,
    data: CommentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommentResponse:
    post = await db.get(Post, post_id)
    is_author = post is not None and current_user.id == post.user_id
    if not post or (post.moderation_status != "PUBLISHED" and not is_author):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found",
        )

    body_clean = data.body.strip()
    if not body_clean:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Comment body cannot be blank",
        )

    comment = PostComment(
        post_id=post_id,
        user_id=current_user.id,
        body=body_clean,
    )
    db.add(comment)
    post.comments_count += 1

    await db.commit()
    await db.refresh(comment)

    return CommentResponse(
        id=comment.id,
        post_id=comment.post_id,
        user_id=comment.user_id,
        body=comment.body,
        created_at=comment.created_at,
        author=PostAuthorResponse.model_validate(current_user),
    )


@router.delete(
    "/{post_id}/comments/{comment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a comment from a post",
)
async def delete_comment(
    post_id: uuid.UUID,
    comment_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    comment = await db.get(PostComment, comment_id)
    if not comment or comment.post_id != post_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found",
        )

    post = await db.get(Post, post_id)
    # Only comment author or post author can delete
    if comment.user_id != current_user.id and (not post or post.user_id != current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to delete this comment",
        )

    await db.delete(comment)
    if post and post.comments_count > 0:
        post.comments_count -= 1
    await db.commit()
