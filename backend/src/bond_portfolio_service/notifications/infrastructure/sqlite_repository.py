from __future__ import annotations

import sqlite3
from collections.abc import Sequence
from datetime import date, datetime, timezone
from pathlib import Path
from uuid import uuid4

from bond_portfolio_service.notifications.application.ports import NotificationRepository
from bond_portfolio_service.notifications.domain.models import NotificationItem


class SqliteNotificationRepository(NotificationRepository):
    def __init__(self, database_path: str) -> None:
        if database_path != ":memory:":
            Path(database_path).parent.mkdir(parents=True, exist_ok=True)
        self._connection = sqlite3.connect(database_path, check_same_thread=False)
        self._connection.row_factory = sqlite3.Row
        self._init_schema()

    def save(self, item: NotificationItem) -> NotificationItem:
        with self._connection:
            self._connection.execute(
                """
                INSERT INTO notifications (id, user_id, severity, category, portfolio_id,
                                           title, message, event_date, is_read, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    is_read = excluded.is_read
                """,
                (
                    item.id,
                    item.user_id,
                    item.severity,
                    item.category,
                    item.portfolio_id,
                    item.title,
                    item.message,
                    item.event_date.isoformat() if item.event_date else None,
                    1 if item.is_read else 0,
                    item.created_at.isoformat(),
                ),
            )
        return item

    def list_for_user(
        self,
        user_id: str,
        unread_only: bool = False,
        limit: int = 50,
    ) -> Sequence[NotificationItem]:
        query = """
            SELECT id, user_id, severity, category, portfolio_id,
                   title, message, event_date, is_read, created_at
            FROM notifications
            WHERE user_id = ?
        """
        params: list[object] = [user_id]
        if unread_only:
            query += " AND is_read = 0"
        query += " ORDER BY created_at DESC LIMIT ?"
        params.append(limit)
        rows = self._connection.execute(query, params).fetchall()
        return [_row_to_item(row) for row in rows]

    def mark_read(self, notification_id: str, user_id: str) -> None:
        with self._connection:
            self._connection.execute(
                "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
                (notification_id, user_id),
            )

    def _init_schema(self) -> None:
        with self._connection:
            self._connection.execute(
                """
                CREATE TABLE IF NOT EXISTS notifications (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    severity TEXT NOT NULL,
                    category TEXT NOT NULL,
                    portfolio_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    message TEXT NOT NULL,
                    event_date TEXT,
                    is_read INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                )
                """
            )
            self._connection.execute(
                "CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id)"
            )


def _row_to_item(row: sqlite3.Row) -> NotificationItem:
    event_date_raw = row["event_date"]
    return NotificationItem(
        id=row["id"],
        user_id=row["user_id"],
        severity=row["severity"],
        category=row["category"],
        portfolio_id=row["portfolio_id"],
        title=row["title"],
        message=row["message"],
        event_date=date.fromisoformat(event_date_raw) if event_date_raw else None,
        is_read=bool(row["is_read"]),
        created_at=datetime.fromisoformat(row["created_at"]),
    )
