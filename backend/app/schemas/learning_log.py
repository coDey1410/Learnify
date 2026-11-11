import uuid
from datetime import date, datetime

from pydantic import Field, field_validator

from app.schemas.common import BaseSchema, HeatmapDayItem
from app.schemas.topic import TopicResponse


class LearningLogCreateRequest(BaseSchema):
    topic_id: uuid.UUID = Field(description="UUID of the associated topic")
    title: str = Field(
        min_length=1,
        max_length=160,
        description="Concise description of what was learned",
    )
    notes: str = Field(
        default="",
        description="Detailed private notes in markdown or plain text",
    )
    duration_minutes: int = Field(
        default=0,
        ge=0,
        description="Time spent learning in minutes (>= 0)",
    )
    learned_date: date = Field(
        description="Date when the learning occurred (restricted to today or yesterday)",
    )

    @field_validator("learned_date")
    @classmethod
    def validate_learned_date_window(cls, v: date) -> date:
        today = date.today()
        # Allow today or yesterday
        diff = (today - v).days
        if diff < 0 or diff > 1:
            raise ValueError("learned_date must be either today or yesterday")
        return v


class LearningLogResponse(BaseSchema):
    id: uuid.UUID
    user_id: uuid.UUID
    topic_id: uuid.UUID
    title: str
    notes: str = ""
    duration_minutes: int = 0
    learned_date: date
    created_at: datetime
    topic: TopicResponse | None = None


class LogsByTopic(BaseSchema):
    topic: TopicResponse
    logs: list[LearningLogResponse]
    total_duration_minutes: int = 0


class DashboardResponse(BaseSchema):
    current_streak: int = 0
    longest_streak: int = 0
    today_minutes: int = 0
    today_logs_count: int = 0
    logs_by_topic: list[LogsByTopic] = Field(default_factory=list)
    private_heatmap_365: list[HeatmapDayItem] = Field(default_factory=list)
