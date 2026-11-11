import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Integer, String, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.learning_log import LearningLog
    from app.models.post import Post
    from app.models.user import User


class Topic(Base):
    __tablename__ = "topics"
    __table_args__ = (
        UniqueConstraint("user_id", "slug", name="uq_topics_user_id_slug"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )
    slug: Mapped[str] = mapped_column(
        String(60),
        nullable=False,
    )
    color_hex: Mapped[str] = mapped_column(
        String(7),
        nullable=False,
        default="#10B981",
        server_default=text("'#10B981'"),
    )
    total_logs_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    total_posts_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default=text("0"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("NOW()"),
    )

    # Relationships
    user: Mapped["User"] = relationship(
        "User",
        back_populates="topics",
    )
    learning_logs: Mapped[list["LearningLog"]] = relationship(
        "LearningLog",
        back_populates="topic",
    )
    posts: Mapped[list["Post"]] = relationship(
        "Post",
        back_populates="topic",
    )

