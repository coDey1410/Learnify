import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, DateTime, Integer, String, Text, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship, synonym

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.learning_log import LearningLog
    from app.models.post import Post
    from app.models.social import DailyActivityHeatmap, PostComment, PostLike
    from app.models.topic import Topic


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    username: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
        index=True,
    )
    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
        index=True,
    )
    password_hash: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    hashed_password = synonym("password_hash")
    google_sub: Mapped[str | None] = mapped_column(
        String(255),
        unique=True,
        nullable=True,
        index=True,
    )
    is_email_verified: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    display_name: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )
    bio: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="",
        server_default=text("''"),
    )
    avatar_url: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    current_streak: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    longest_streak: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    last_active_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("NOW()"),
    )

    # Relationships
    topics: Mapped[list["Topic"]] = relationship(
        "Topic",
        back_populates="user",
        cascade="all, delete-orphan",
    )
    learning_logs: Mapped[list["LearningLog"]] = relationship(
        "LearningLog",
        back_populates="user",
        cascade="all, delete-orphan",
    )
    posts: Mapped[list["Post"]] = relationship(
        "Post",
        back_populates="author",
        cascade="all, delete-orphan",
    )
    likes: Mapped[list["PostLike"]] = relationship(
        "PostLike",
        back_populates="user",
        cascade="all, delete-orphan",
    )
    comments: Mapped[list["PostComment"]] = relationship(
        "PostComment",
        back_populates="user",
        cascade="all, delete-orphan",
    )
    heatmap_entries: Mapped[list["DailyActivityHeatmap"]] = relationship(
        "DailyActivityHeatmap",
        back_populates="user",
        cascade="all, delete-orphan",
    )

