import uuid
from datetime import date, timedelta
from unittest.mock import AsyncMock

import pytest

from app.models.user import User
from app.services.streak_service import check_and_update_streak, record_activity


@pytest.mark.asyncio
async def test_first_time_activity():
    session = AsyncMock()
    user = User(
        id=uuid.uuid4(),
        username="testuser",
        email="test@example.com",
        display_name="Test",
        current_streak=0,
        longest_streak=0,
        last_active_date=None,
    )
    today = date(2026, 11, 11)
    await record_activity(session, user, today)

    assert user.current_streak == 1
    assert user.longest_streak == 1
    assert user.last_active_date == today


@pytest.mark.asyncio
async def test_consecutive_day_streak_increase():
    session = AsyncMock()
    user = User(
        id=uuid.uuid4(),
        username="testuser",
        email="test@example.com",
        display_name="Test",
        current_streak=3,
        longest_streak=5,
        last_active_date=date(2026, 11, 10),
    )
    today = date(2026, 11, 11)
    await record_activity(session, user, today)

    assert user.current_streak == 4
    assert user.longest_streak == 5
    assert user.last_active_date == today


@pytest.mark.asyncio
async def test_same_day_streak_unchanged():
    session = AsyncMock()
    user = User(
        id=uuid.uuid4(),
        username="testuser",
        email="test@example.com",
        display_name="Test",
        current_streak=4,
        longest_streak=5,
        last_active_date=date(2026, 11, 11),
    )
    today = date(2026, 11, 11)
    await record_activity(session, user, today)

    assert user.current_streak == 4
    assert user.longest_streak == 5
    assert user.last_active_date == today


@pytest.mark.asyncio
async def test_broken_streak_gap_greater_than_one_day():
    session = AsyncMock()
    user = User(
        id=uuid.uuid4(),
        username="testuser",
        email="test@example.com",
        display_name="Test",
        current_streak=10,
        longest_streak=15,
        last_active_date=date(2026, 11, 5),
    )
    today = date(2026, 11, 11)
    await record_activity(session, user, today)

    # Broken streak resets to 1, longest preserved
    assert user.current_streak == 1
    assert user.longest_streak == 15
    assert user.last_active_date == today


@pytest.mark.asyncio
async def test_grace_window_check():
    session = AsyncMock()
    today = date(2026, 11, 11)

    # Active today: streak remains intact
    user_today = User(
        id=uuid.uuid4(),
        username="u1",
        email="u1@example.com",
        display_name="U1",
        current_streak=5,
        longest_streak=5,
        last_active_date=today,
    )
    res = await check_and_update_streak(session, user_today, today)
    assert res == 5
    assert user_today.current_streak == 5

    # Active yesterday: grace window active!
    user_yesterday = User(
        id=uuid.uuid4(),
        username="u2",
        email="u2@example.com",
        display_name="U2",
        current_streak=5,
        longest_streak=5,
        last_active_date=today - timedelta(days=1),
    )
    res = await check_and_update_streak(session, user_yesterday, today)
    assert res == 5
    assert user_yesterday.current_streak == 5

    # Inactive 2 days ago: grace window lapsed!
    user_lapsed = User(
        id=uuid.uuid4(),
        username="u3",
        email="u3@example.com",
        display_name="U3",
        current_streak=5,
        longest_streak=5,
        last_active_date=today - timedelta(days=2),
    )
    res = await check_and_update_streak(session, user_lapsed, today)
    assert res == 0
    assert user_lapsed.current_streak == 0
