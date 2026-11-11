import uuid
from datetime import datetime

from pydantic import Field

from app.schemas.common import BaseSchema, PaginatedResponse
from app.schemas.post import PostAuthorResponse


class CommentCreateRequest(BaseSchema):
    body: str = Field(
        min_length=1,
        max_length=1000,
        description="Comment text body (1 to 1000 characters)",
    )


class CommentResponse(BaseSchema):
    id: uuid.UUID
    post_id: uuid.UUID
    user_id: uuid.UUID
    body: str
    created_at: datetime
    author: PostAuthorResponse


class PaginatedCommentsResponse(PaginatedResponse[CommentResponse]):
    pass
