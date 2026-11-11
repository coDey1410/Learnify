import uuid
from datetime import date, timedelta

import pytest
from pydantic import ValidationError

from app.schemas.auth import (
    UserRegisterRequest,
)
from app.schemas.comment import CommentCreateRequest
from app.schemas.common import HeatmapDayItem
from app.schemas.learning_log import (
    LearningLogCreateRequest,
)
from app.schemas.topic import TopicCreateRequest


def test_user_register_request_valid():
    req = UserRegisterRequest(
        username="john_doe",
        email="John.Doe@example.com",
        password="securePassword123",
        display_name="John Doe",
    )
    assert req.username == "john_doe"
    assert req.email == "john.doe@example.com"  # Normalized lowercase
    assert req.display_name == "John Doe"


def test_user_register_request_invalid_email():
    with pytest.raises(ValidationError):
        UserRegisterRequest(
            username="john_doe",
            email="invalid-email",
            password="securePassword123",
            display_name="John Doe",
        )


def test_user_register_request_short_password():
    with pytest.raises(ValidationError):
        UserRegisterRequest(
            username="john_doe",
            email="john@example.com",
            password="short",
            display_name="John Doe",
        )


def test_topic_create_request():
    req = TopicCreateRequest(name="Machine Learning", color_hex="#3B82F6")
    assert req.name == "Machine Learning"
    assert req.color_hex == "#3B82F6"

    # Invalid hex
    with pytest.raises(ValidationError):
        TopicCreateRequest(name="Invalid", color_hex="not-a-hex")


def test_learning_log_validation_today_yesterday():
    today = date.today()
    yesterday = today - timedelta(days=1)
    two_days_ago = today - timedelta(days=2)
    tomorrow = today + timedelta(days=1)

    # Today is valid
    req_today = LearningLogCreateRequest(
        topic_id=uuid.uuid4(),
        title="Learned Vector DBs",
        duration_minutes=45,
        learned_date=today,
    )
    assert req_today.learned_date == today

    # Yesterday is valid
    req_yesterday = LearningLogCreateRequest(
        topic_id=uuid.uuid4(),
        title="Learned Postgres",
        duration_minutes=30,
        learned_date=yesterday,
    )
    assert req_yesterday.learned_date == yesterday

    # 2 days ago is invalid
    with pytest.raises(ValidationError):
        LearningLogCreateRequest(
            topic_id=uuid.uuid4(),
            title="Old learning",
            duration_minutes=30,
            learned_date=two_days_ago,
        )

    # Tomorrow is invalid
    with pytest.raises(ValidationError):
        LearningLogCreateRequest(
            topic_id=uuid.uuid4(),
            title="Future learning",
            duration_minutes=30,
            learned_date=tomorrow,
        )


def test_heatmap_item_levels():
    item = HeatmapDayItem(date="2026-11-11", count=5, level=3)
    assert item.level == 3
    assert item.count == 5

    with pytest.raises(ValidationError):
        HeatmapDayItem(date="2026-11-11", count=1, level=5)  # level must be <= 4


def test_comment_create_request():
    req = CommentCreateRequest(body="Great article!")
    assert req.body == "Great article!"

    with pytest.raises(ValidationError):
        CommentCreateRequest(body="")  # min_length=1

    with pytest.raises(ValidationError):
        CommentCreateRequest(body="a" * 1001)  # max_length=1000
