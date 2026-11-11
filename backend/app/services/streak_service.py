from datetime import date

from sqlalchemy import distinct, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.learning_log import LearningLog
from app.models.user import User


async def record_activity(
    session: AsyncSession,
    user: User,
    activity_date: date,
) -> None:
    """Updates the user's current and longest streak based on activity on `activity_date`.

    Supports Today and Yesterday grace window:
    - If activity_date == last_active_date: streak is maintained (no double count).
    - If activity_date == last_active_date + 1: consecutive day! streak incremented.
    - If activity_date > last_active_date + 1: streak was broken, reset to 1.
    - If activity_date < last_active_date: retroactive yesterday log while already active today;
      maintains current streak.
    """
    if user.last_active_date is None or user.current_streak == 0:
        user.current_streak = 1
        user.longest_streak = max(user.longest_streak, 1)
        user.last_active_date = activity_date
        return

    if activity_date == user.last_active_date:
        # Same day logging, streak unchanged
        return

    if activity_date > user.last_active_date:
        days_diff = (activity_date - user.last_active_date).days
        if days_diff == 1:
            # Consecutive day!
            user.current_streak += 1
            user.longest_streak = max(user.longest_streak, user.current_streak)
            user.last_active_date = activity_date
        else:
            # Gap > 1 day, streak reset
            user.current_streak = 1
            user.longest_streak = max(user.longest_streak, 1)
            user.last_active_date = activity_date
    else:
        # Retroactive logging for yesterday when today was already logged:
        # Keep user.last_active_date as the latest active date (today).
        pass


async def check_and_update_streak(
    session: AsyncSession,
    user: User,
    check_date: date | None = None,
) -> int:
    """Validates whether the user's streak has lapsed beyond the Today/Yesterday grace window.

    If more than 1 day has passed since user.last_active_date, the streak has expired
    and is reset to 0 in both memory and the database session.
    Returns the current effective streak.
    """
    if user.last_active_date is None or user.current_streak == 0:
        return 0

    if check_date is None:
        check_date = date.today()

    days_since_active = (check_date - user.last_active_date).days

    if days_since_active <= 1:
        # Grace window active (either active today or active yesterday)
        return user.current_streak

    # Grace window lapsed (2 or more days of inactivity)
    user.current_streak = 0
    return 0


async def recalculate_streak(
    session: AsyncSession,
    user: User,
    reference_date: date | None = None,
) -> tuple[int, int]:
    """Comprehensively recalculates current_streak, longest_streak, and last_active_date

    from all remaining learning logs. Used when an entry is deleted to maintain
    data integrity.
    """
    if reference_date is None:
        reference_date = date.today()

    stmt = (
        select(distinct(LearningLog.learned_date))
        .where(LearningLog.user_id == user.id)
        .order_by(LearningLog.learned_date.asc())
    )
    result = await session.execute(stmt)
    active_dates = [row[0] for row in result.all()]

    if not active_dates:
        user.current_streak = 0
        user.longest_streak = 0
        user.last_active_date = None
        return 0, 0

    longest_streak = 0
    current_running_streak = 0
    prev_date: date | None = None

    for d in active_dates:
        if prev_date is None:
            current_running_streak = 1
        else:
            diff = (d - prev_date).days
            if diff == 1:
                current_running_streak += 1
            else:
                current_running_streak = 1
        longest_streak = max(longest_streak, current_running_streak)
        prev_date = d

    # Calculate current streak based on the grace window from reference_date
    last_date = active_dates[-1]
    days_since_last = (reference_date - last_date).days

    if days_since_last <= 1:
        # Find continuous streak leading up to last_date
        current_streak = 1
        for i in range(len(active_dates) - 2, -1, -1):
            if (active_dates[i + 1] - active_dates[i]).days == 1:
                current_streak += 1
            else:
                break
    else:
        current_streak = 0

    user.current_streak = current_streak
    user.longest_streak = longest_streak
    user.last_active_date = last_date

    return current_streak, longest_streak
