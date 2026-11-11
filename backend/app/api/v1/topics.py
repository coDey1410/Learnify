from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.utils import slugify
from app.models.topic import Topic
from app.models.user import User
from app.schemas.topic import TopicCreateRequest, TopicResponse

router = APIRouter(prefix="/topics", tags=["Topics"])


@router.get(
    "/",
    response_model=list[TopicResponse],
    summary="List all topics belonging to current user",
)
async def list_topics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[TopicResponse]:
    stmt = (
        select(Topic)
        .where(Topic.user_id == current_user.id)
        .order_by(Topic.created_at.desc())
    )
    result = await db.execute(stmt)
    topics = result.scalars().all()
    return [TopicResponse.model_validate(t) for t in topics]


@router.post(
    "/",
    response_model=TopicResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new topic for the current user",
)
async def create_topic(
    data: TopicCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TopicResponse:
    base_slug = slugify(data.name)[:50]
    if not base_slug:
        base_slug = "topic"

    # Ensure uniqueness per user
    slug = base_slug
    counter = 1
    while True:
        check_stmt = select(Topic).where(
            Topic.user_id == current_user.id,
            Topic.slug == slug,
        )
        existing = (await db.execute(check_stmt)).scalar_one_or_none()
        if not existing:
            break
        slug = f"{base_slug[:45]}-{counter}"
        counter += 1

    topic = Topic(
        user_id=current_user.id,
        name=data.name.strip(),
        slug=slug,
        color_hex=data.color_hex.upper(),
    )
    db.add(topic)
    await db.commit()
    await db.refresh(topic)

    return TopicResponse.model_validate(topic)
