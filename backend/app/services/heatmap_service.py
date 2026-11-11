import uuid
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.post import Post
from app.models.social import DailyActivityHeatmap
from app.models.topic import Topic
from app.schemas.common import HeatmapDayItem


def calculate_heatmap_level(count: int) -> int:
    """Calculates discrete intensity level (0 to 4) for heatmap activity count.

    Levels:
      0: 0 actions
      1: 1 action
      2: 2-3 actions
      3: 4-5 actions
      4: 6+ actions
    """
    if count <= 0:
        return 0
    elif count == 1:
        return 1
    elif count in (2, 3):
        return 2
    elif count in (4, 5):
        return 3
    return 4


async def increment_private_logs(
    session: AsyncSession,
    user_id: uuid.UUID,
    activity_date: date,
    delta: int = 1,
) -> None:
    """Atomically increments the private logs counter for the user on a specific date.

    Uses PostgreSQL ON CONFLICT (user_id, activity_date) DO UPDATE.
    """
    stmt = (
        pg_insert(DailyActivityHeatmap)
        .values(
            user_id=user_id,
            activity_date=activity_date,
            private_logs_count=delta,
            public_posts_count=0,
        )
        .on_conflict_do_update(
            index_elements=[
                DailyActivityHeatmap.user_id,
                DailyActivityHeatmap.activity_date,
            ],
            set_={
                "private_logs_count": DailyActivityHeatmap.private_logs_count + delta
            },
        )
    )
    await session.execute(stmt)


async def decrement_private_logs(
    session: AsyncSession,
    user_id: uuid.UUID,
    activity_date: date,
    delta: int = 1,
) -> None:
    """Atomically decrements the private logs counter, ensuring it does not drop below 0."""
    stmt = (
        pg_insert(DailyActivityHeatmap)
        .values(
            user_id=user_id,
            activity_date=activity_date,
            private_logs_count=0,
            public_posts_count=0,
        )
        .on_conflict_do_update(
            index_elements=[
                DailyActivityHeatmap.user_id,
                DailyActivityHeatmap.activity_date,
            ],
            set_={
                "private_logs_count": func.greatest(
                    0, DailyActivityHeatmap.private_logs_count - delta
                )
            },
        )
    )
    await session.execute(stmt)


async def increment_public_posts(
    session: AsyncSession,
    user_id: uuid.UUID,
    activity_date: date,
    delta: int = 1,
) -> None:
    """Atomically increments the public posts counter for the user on a specific date."""
    stmt = (
        pg_insert(DailyActivityHeatmap)
        .values(
            user_id=user_id,
            activity_date=activity_date,
            private_logs_count=0,
            public_posts_count=delta,
        )
        .on_conflict_do_update(
            index_elements=[
                DailyActivityHeatmap.user_id,
                DailyActivityHeatmap.activity_date,
            ],
            set_={
                "public_posts_count": DailyActivityHeatmap.public_posts_count + delta
            },
        )
    )
    await session.execute(stmt)


async def decrement_public_posts(
    session: AsyncSession,
    user_id: uuid.UUID,
    activity_date: date,
    delta: int = 1,
) -> None:
    """Atomically decrements the public posts counter, ensuring it does not drop below 0."""
    stmt = (
        pg_insert(DailyActivityHeatmap)
        .values(
            user_id=user_id,
            activity_date=activity_date,
            private_logs_count=0,
            public_posts_count=0,
        )
        .on_conflict_do_update(
            index_elements=[
                DailyActivityHeatmap.user_id,
                DailyActivityHeatmap.activity_date,
            ],
            set_={
                "public_posts_count": func.greatest(
                    0, DailyActivityHeatmap.public_posts_count - delta
                )
            },
        )
    )
    await session.execute(stmt)


async def get_private_heatmap(
    session: AsyncSession,
    user_id: uuid.UUID,
    end_date: date | None = None,
    days: int = 365,
) -> list[HeatmapDayItem]:
    """Retrieves full 365-day activity heatmap (private logs + public posts) for private dashboard."""
    if end_date is None:
        end_date = date.today()
    start_date = end_date - timedelta(days=days - 1)

    stmt = select(DailyActivityHeatmap).where(
        DailyActivityHeatmap.user_id == user_id,
        DailyActivityHeatmap.activity_date >= start_date,
        DailyActivityHeatmap.activity_date <= end_date,
    )
    result = await session.execute(stmt)
    records = result.scalars().all()

    counts_by_date = {
        row.activity_date: (row.private_logs_count + row.public_posts_count)
        for row in records
    }

    heatmap: list[HeatmapDayItem] = []
    current_d = start_date
    while current_d <= end_date:
        cnt = counts_by_date.get(current_d, 0)
        heatmap.append(
            HeatmapDayItem(
                date=current_d.isoformat(),
                count=cnt,
                level=calculate_heatmap_level(cnt),
            )
        )
        current_d += timedelta(days=1)

    return heatmap


async def get_public_heatmap(
    session: AsyncSession,
    user_id: uuid.UUID,
    topic_slug: str | None = None,
    year: int | None = None,
    days: int = 365,
) -> list[HeatmapDayItem]:
    """Retrieves public heatmap for user profile.

    Reflects only public posts. If topic_slug is provided, dynamically filters
    posts matching that topic.
    """
    today = date.today()
    if year:
        if year == today.year:
            end_date = today
            start_date = end_date - timedelta(days=days - 1)
        else:
            start_date = date(year, 1, 1)
            end_date = date(year, 12, 31)
    else:
        end_date = today
        start_date = end_date - timedelta(days=days - 1)

    counts_by_date: dict[date, int] = {}

    if topic_slug:
        # Dynamically aggregate public posts count for the specific topic
        stmt = (
            select(Post.published_date, func.count(Post.id))
            .join(Topic, Post.topic_id == Topic.id)
            .where(
                Post.user_id == user_id,
                Post.is_published.is_(True),
                Topic.slug == topic_slug,
                Post.published_date >= start_date,
                Post.published_date <= end_date,
            )
            .group_by(Post.published_date)
        )
        result = await session.execute(stmt)
        for row_date, post_count in result.all():
            counts_by_date[row_date] = post_count
    else:
        # Query public_posts_count directly from daily_activity_heatmap
        stmt = select(DailyActivityHeatmap).where(
            DailyActivityHeatmap.user_id == user_id,
            DailyActivityHeatmap.activity_date >= start_date,
            DailyActivityHeatmap.activity_date <= end_date,
        )
        result = await session.execute(stmt)
        for row in result.scalars().all():
            counts_by_date[row.activity_date] = row.public_posts_count

    heatmap: list[HeatmapDayItem] = []
    current_d = start_date
    while current_d <= end_date:
        cnt = counts_by_date.get(current_d, 0)
        heatmap.append(
            HeatmapDayItem(
                date=current_d.isoformat(),
                count=cnt,
                level=calculate_heatmap_level(cnt),
            )
        )
        current_d += timedelta(days=1)

    return heatmap
