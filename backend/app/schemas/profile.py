
from pydantic import Field

from app.schemas.common import BaseSchema, HeatmapDayItem, PaginatedResponse
from app.schemas.post import PostListItemResponse
from app.schemas.topic import TopicResponse


class UserProfileResponse(BaseSchema):
    username: str
    display_name: str
    bio: str = ""
    avatar_url: str | None = None
    current_streak: int = 0
    longest_streak: int = 0


class PublicProfileResponse(BaseSchema):
    user: UserProfileResponse
    topics: list[TopicResponse] = Field(default_factory=list)
    heatmap: list[HeatmapDayItem] = Field(default_factory=list)


class PaginatedPostsResponse(PaginatedResponse[PostListItemResponse]):
    pass
