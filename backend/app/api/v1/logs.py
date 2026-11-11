import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.learning_log import LearningLog
from app.models.topic import Topic
from app.models.user import User
from app.schemas.learning_log import (
    DashboardResponse,
    LearningLogCreateRequest,
    LearningLogResponse,
    LogsByTopic,
)
from app.schemas.topic import TopicResponse
from app.services import heatmap_service, streak_service

router = APIRouter(prefix="/logs", tags=["Learning Logs"])


@router.post(
    "/",
    response_model=LearningLogResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Record a new private learning log",
)
async def create_learning_log(
    data: LearningLogCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LearningLogResponse:
    # Verify topic exists and belongs to user
    topic = await db.get(Topic, data.topic_id)
    if not topic or topic.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Topic not found",
        )

    # 1. Create log
    log = LearningLog(
        user_id=current_user.id,
        topic_id=data.topic_id,
        title=data.title.strip(),
        notes=data.notes.strip(),
        duration_minutes=data.duration_minutes,
        learned_date=data.learned_date,
    )
    db.add(log)

    # 2. Update topic counter
    topic.total_logs_count += 1

    # 3. Heatmap upsert (atomic ON CONFLICT)
    await heatmap_service.increment_private_logs(
        db, current_user.id, data.learned_date
    )

    # 4. Streak update with Today/Yesterday grace-window
    await streak_service.record_activity(db, current_user, data.learned_date)

    # Atomic commit
    await db.commit()
    await db.refresh(log)

    # Attach loaded topic for serialized response
    response = LearningLogResponse.model_validate(log)
    response.topic = TopicResponse.model_validate(topic)
    return response


@router.get(
    "/dashboard",
    response_model=DashboardResponse,
    summary="Get private learning dashboard stats, logs grouped by topic, and 365-day heatmap",
)
async def get_dashboard(
    query_date: date | None = Query(default=None, alias="date"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DashboardResponse:
    target_date = query_date or date.today()

    # Verify streak status
    await streak_service.check_and_update_streak(db, current_user, target_date)
    await db.commit()

    # Fetch logs for the specified date
    stmt = (
        select(LearningLog)
        .options(selectinload(LearningLog.topic))
        .where(
            LearningLog.user_id == current_user.id,
            LearningLog.learned_date == target_date,
        )
        .order_by(LearningLog.created_at.desc())
    )
    result = await db.execute(stmt)
    logs = result.scalars().all()

    today_minutes = sum(l.duration_minutes for l in logs)
    today_logs_count = len(logs)

    # Group logs by topic
    topic_groups: dict[uuid.UUID, tuple[Topic, list[LearningLog]]] = {}
    for l in logs:
        if l.topic_id not in topic_groups:
            topic_groups[l.topic_id] = (l.topic, [])
        topic_groups[l.topic_id][1].append(l)

    logs_by_topic: list[LogsByTopic] = []
    for topic_entity, topic_logs in topic_groups.values():
        total_duration = sum(item.duration_minutes for item in topic_logs)
        logs_by_topic.append(
            LogsByTopic(
                topic=TopicResponse.model_validate(topic_entity),
                logs=[
                    LearningLogResponse(
                        **{
                            **LearningLogResponse.model_validate(item).model_dump(
                                exclude={"topic"}
                            ),
                            "topic": TopicResponse.model_validate(topic_entity),
                        }
                    )
                    for item in topic_logs
                ],
                total_duration_minutes=total_duration,
            )
        )

    # 365-day private heatmap
    private_heatmap = await heatmap_service.get_private_heatmap(
        db, current_user.id, end_date=target_date
    )

    return DashboardResponse(
        current_streak=current_user.current_streak,
        longest_streak=current_user.longest_streak,
        today_minutes=today_minutes,
        today_logs_count=today_logs_count,
        logs_by_topic=logs_by_topic,
        private_heatmap_365=private_heatmap,
    )


@router.delete(
    "/{log_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a private learning log and decrement heatmap counter",
)
async def delete_learning_log(
    log_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    stmt = select(LearningLog).where(
        LearningLog.id == log_id,
        LearningLog.user_id == current_user.id,
    )
    result = await db.execute(stmt)
    log = result.scalar_one_or_none()

    if not log:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning log not found",
        )

    # Decrement topic counter
    topic = await db.get(Topic, log.topic_id)
    if topic and topic.total_logs_count > 0:
        topic.total_logs_count -= 1

    # Decrement heatmap counter atomically
    await heatmap_service.decrement_private_logs(
        db, current_user.id, log.learned_date
    )

    # Delete the record
    await db.delete(log)

    # Recalculate streak from remaining entries
    await streak_service.recalculate_streak(db, current_user)

    await db.commit()
