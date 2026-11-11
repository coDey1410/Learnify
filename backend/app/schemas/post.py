import uuid
from datetime import date, datetime

from pydantic import Field

from app.schemas.common import BaseSchema
from app.schemas.topic import TopicResponse


class ReviewFeedback(BaseSchema):
    violated_criteria: list[str] = Field(
        default_factory=list,
        description="List of violated publishing criteria codes",
    )
    summary: str = Field(
        default="",
        description="Constructive 1-sentence overview of needed changes",
    )
    actionable_fixes: list[str] = Field(
        default_factory=list,
        description="Concrete steps the author should take to pass review",
    )
    reviewed_at: str = Field(
        description="ISO 8601 timestamp when the review completed",
    )


class PostAuthorResponse(BaseSchema):
    id: uuid.UUID
    username: str
    display_name: str
    avatar_url: str | None = None


class PostCreateRequest(BaseSchema):
    topic_id: uuid.UUID = Field(description="UUID of the topic tag")
    source_log_id: uuid.UUID | None = Field(
        default=None,
        description="Optional source learning log promoted to this post",
    )
    title: str = Field(
        min_length=1,
        max_length=160,
        description="Public post title",
    )
    content_markdown: str = Field(
        min_length=1,
        description="Markdown formatted post body",
    )
    is_published: bool = Field(
        default=True,
        description="True for public discovery, False for private draft",
    )


class PostUpdateRequest(BaseSchema):
    topic_id: uuid.UUID = Field(description="UUID of the topic tag")
    title: str = Field(
        min_length=1,
        max_length=160,
        description="Public post title",
    )
    content_markdown: str = Field(
        min_length=1,
        description="Markdown formatted post body",
    )


class PostDetailResponse(BaseSchema):
    id: uuid.UUID
    user_id: uuid.UUID
    topic_id: uuid.UUID
    source_log_id: uuid.UUID | None = None
    slug: str
    title: str
    content_markdown: str
    is_published: bool = True
    moderation_status: str = "UNDER_REVIEW"
    review_feedback: ReviewFeedback | dict | None = None
    likes_count: int = 0
    comments_count: int = 0
    published_date: date
    created_at: datetime
    updated_at: datetime
    author: PostAuthorResponse
    topic: TopicResponse
    is_liked_by_me: bool = False


# Alias PostRead for architectural consistency
PostRead = PostDetailResponse


class PostListItemResponse(BaseSchema):
    id: uuid.UUID
    slug: str
    title: str
    content_snippet: str = ""
    published_date: date
    moderation_status: str = "PUBLISHED"
    review_feedback: ReviewFeedback | dict | None = None
    likes_count: int = 0
    comments_count: int = 0
    topic: TopicResponse
    author: PostAuthorResponse


class LikeToggleResponse(BaseSchema):
    liked: bool = Field(description="True if liked after toggle, False if unliked")
    likes_count: int = Field(ge=0, description="Updated total likes count for the post")
