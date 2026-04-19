from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime


@dataclass(frozen=True)
class NotificationItem:
    id: str
    user_id: str
    severity: str
    category: str
    portfolio_id: str
    title: str
    message: str
    event_date: date | None
    is_read: bool
    created_at: datetime
