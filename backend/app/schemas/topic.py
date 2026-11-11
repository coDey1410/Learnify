import uuid
from datetime import datetime

from pydantic import Field

from app.schemas.common import BaseSchema


class TopicCreateRequest(BaseSchema):
    name: str = Field(
        min_length=1,
        max_length=50,
        description="Topic display name",
    )
    color_hex: str = Field(
        default="#10B981",
        pattern=r"^#[0-9a-fA-F]{6}$",
        description="Hexadecimal color string e.g. #10B981",
    )


class TopicResponse(BaseSchema):
    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    slug: str
    color_hex: str
    total_logs_count: int = 0
    total_posts_count: int = 0
    created_at: datetime
