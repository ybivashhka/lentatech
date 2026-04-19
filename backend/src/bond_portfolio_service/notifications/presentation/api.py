from __future__ import annotations

from dataclasses import asdict
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException

from bond_portfolio_service.auth.dependencies import get_current_active_user
from bond_portfolio_service.auth.models import User
from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.notifications.application.inbox import build_notification_inbox
from bond_portfolio_service.notifications.application.ports import NotificationRepository
from bond_portfolio_service.notifications.domain.models import NotificationItem
from bond_portfolio_service.portfolio.application.analyze_portfolio import PortfolioAnalyzer
from bond_portfolio_service.portfolio.application.ports import SavedPortfolioRepository
from bond_portfolio_service.presentation.api.mappers import portfolio_from_positions
from bond_portfolio_service.presentation.api.schemas import PositionIn
from bond_portfolio_service.users.application.ports import UserGoalRepository


def create_notifications_router(
    bond_repository: BondRepository,
    saved_portfolio_repository: SavedPortfolioRepository,
    user_goal_repository: UserGoalRepository,
    portfolio_analyzer: PortfolioAnalyzer,
    notification_repository: NotificationRepository | None = None,
) -> APIRouter:
    router = APIRouter(prefix="/notifications", tags=["notifications"])

    def resolve_user_id(user_id: str | None, current_user: User) -> str:
        resolved_user_id = str(current_user.id)
        if user_id and user_id not in {"demo-user", resolved_user_id}:
            raise HTTPException(status_code=403, detail="Cannot read another user's notifications.")
        return resolved_user_id

    @router.get("/inbox")
    def inbox(
        user_id: str | None = None,
        current_user: User = Depends(get_current_active_user),
    ) -> list[dict[str, object]]:
        resolved_user_id = resolve_user_id(user_id, current_user)
        saved_portfolios = [
            saved_portfolio_repository.get(summary.portfolio_id, resolved_user_id)
            for summary in saved_portfolio_repository.list_for_user(resolved_user_id)
        ]
        analyses = []
        for saved in saved_portfolios:
            portfolio = portfolio_from_positions(
                [
                    PositionIn(isin=position.isin, quantity=position.quantity)
                    for position in saved.positions
                ],
                bond_repository,
            )
            analyses.append(
                portfolio_analyzer.analyze(
                    portfolio,
                    saved.as_of,
                    saved.max_issuer_share,
                    saved.tax_rate,
                    saved.commission_rate,
                )
            )
        return [
            asdict(item)
            for item in build_notification_inbox(
                saved_portfolios,
                analyses,
                user_goal_repository.get(resolved_user_id),
            )
        ]

    @router.get("/persisted")
    def persisted_notifications(
        user_id: str | None = None,
        unread_only: bool = False,
        limit: int = 50,
        current_user: User = Depends(get_current_active_user),
    ) -> list[dict[str, object]]:
        resolved_user_id = resolve_user_id(user_id, current_user)
        if notification_repository is None:
            raise HTTPException(status_code=501, detail="Notification persistence not configured.")
        items = notification_repository.list_for_user(resolved_user_id, unread_only, limit)
        return [asdict(item) for item in items]

    @router.post("/{notification_id}/read")
    def mark_notification_read(
        notification_id: str,
        user_id: str | None = None,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, str]:
        resolved_user_id = resolve_user_id(user_id, current_user)
        if notification_repository is None:
            raise HTTPException(status_code=501, detail="Notification persistence not configured.")
        notification_repository.mark_read(notification_id, resolved_user_id)
        return {"status": "ok"}

    @router.get("/unread-count")
    def unread_count(
        user_id: str | None = None,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, int]:
        resolved_user_id = resolve_user_id(user_id, current_user)
        if notification_repository is None:
            raise HTTPException(status_code=501, detail="Notification persistence not configured.")
        items = notification_repository.list_for_user(resolved_user_id, unread_only=True)
        return {"count": len(items)}

    @router.post("/scan")
    def scan_events(
        user_id: str | None = None,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        resolved_user_id = resolve_user_id(user_id, current_user)
        saved_portfolios = [
            saved_portfolio_repository.get(summary.portfolio_id, resolved_user_id)
            for summary in saved_portfolio_repository.list_for_user(resolved_user_id)
        ]
        if not saved_portfolios:
            return {"scanned": 0, "new_notifications": 0}

        analyses = []
        for saved in saved_portfolios:
            portfolio = portfolio_from_positions(
                [
                    PositionIn(isin=position.isin, quantity=position.quantity)
                    for position in saved.positions
                ],
                bond_repository,
            )
            analyses.append(
                portfolio_analyzer.analyze(
                    portfolio,
                    saved.as_of,
                    saved.max_issuer_share,
                    saved.tax_rate,
                    saved.commission_rate,
                )
            )

        goal = user_goal_repository.get(resolved_user_id)
        inbox_items = build_notification_inbox(saved_portfolios, analyses, goal)

        new_count = 0
        if notification_repository is not None:
            for item in inbox_items:
                if item.severity in ("high", "medium"):
                    notification_item = NotificationItem(
                        id=str(uuid4()),
                        user_id=resolved_user_id,
                        severity=item.severity,
                        category=item.category,
                        portfolio_id=item.portfolio_id,
                        title=item.title,
                        message=item.message,
                        event_date=item.event_date,
                        is_read=False,
                        created_at=datetime.now(timezone.utc),
                    )
                    notification_repository.save(notification_item)
                    new_count += 1

        return {"scanned": len(saved_portfolios), "new_notifications": new_count}

    return router
