from __future__ import annotations

from typing import Protocol

from bond_portfolio_service.users.domain.models import UserGoal


class UserGoalRepository(Protocol):
    def save(self, goal: UserGoal) -> UserGoal:
        """Create or update user investment goal."""

    def get(self, user_id: str) -> UserGoal | None:
        """Return user investment goal when configured."""
