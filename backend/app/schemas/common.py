from typing import TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


class BaseSchema(BaseModel):
    """Base schema enforcing Pydantic v2 ORM mode."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class HeatmapDayItem(BaseSchema):
    """Represents an individual day on the 365-day activity heatmap."""

    date: str = Field(description="ISO 8601 date string YYYY-MM-DD")
    count: int = Field(default=0, ge=0, description="Total activity count for the day")
    level: int = Field(
        default=0,
        ge=0,
        le=4,
        description="Discrete activity level from 0 (none) to 4 (6+ actions)",
    )


class PaginatedResponse[T](BaseSchema):
    """Generic cursor-paginated response envelope."""

    items: list[T]
    next_cursor: str | None = Field(
        default=None,
        description="Opaque cursor string for requesting the next page",
    )
    has_more: bool = Field(
        default=False,
        description="Whether more records are available beyond this page",
    )
    total: int | None = Field(
        default=None,
        description="Optional total count if calculated",
    )
