from __future__ import annotations

from collections.abc import Sequence
from typing import Protocol

from bond_portfolio_service.notifications.domain.models import NotificationItem


class NotificationRepository(Protocol):
    def save(self, item: NotificationItem) -> NotificationItem:
        """Persist a notification."""

    def list_for_user(
        self,
        user_id: str,
        unread_only: bool = False,
        limit: int = 50,
    ) -> Sequence[NotificationItem]:
        """Return notifications for a user."""

    def mark_read(self, notification_id: str, user_id: str) -> None:
        """Mark notification as read."""
