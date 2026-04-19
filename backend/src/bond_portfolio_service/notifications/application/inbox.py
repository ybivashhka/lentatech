from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from bond_portfolio_service.notifications.application.events import (
    EventDetector,
    PortfolioEvent,
    RatingChange,
)
from bond_portfolio_service.portfolio.application.analyze_portfolio import PortfolioAnalysisResult
from bond_portfolio_service.portfolio.domain.saved_portfolio import SavedPortfolio
from bond_portfolio_service.users.domain.models import UserGoal


@dataclass(frozen=True)
class InboxItem:
    severity: str
    category: str
    portfolio_id: str
    title: str
    message: str
    event_date: date | None = None


def build_notification_inbox(
    saved_portfolios: list[SavedPortfolio],
    analyses: list[PortfolioAnalysisResult],
    goal: UserGoal | None,
    rating_changes: list[RatingChange] | None = None,
    deviation_events: list[PortfolioEvent] | None = None,
) -> list[InboxItem]:
    items: list[InboxItem] = []
    for saved, analysis in zip(saved_portfolios, analyses):
        for flag in analysis.risk_flags:
            items.append(
                InboxItem(
                    severity=flag.severity,
                    category="risk",
                    portfolio_id=saved.portfolio_id,
                    title=flag.code,
                    message=f"{saved.name}: {flag.message}",
                )
            )
        for event in analysis.events:
            items.append(
                InboxItem(
                    severity="info",
                    category=event.event_type,
                    portfolio_id=saved.portfolio_id,
                    title=f"{saved.name}: {event.event_type}",
                    message=event.message,
                    event_date=event.date,
                )
            )
        if analysis.low_cash_flow_months:
            items.append(
                InboxItem(
                    severity="medium",
                    category="cash_flow",
                    portfolio_id=saved.portfolio_id,
                    title="Слабые месяцы выплат",
                    message=f"{saved.name}: {', '.join(analysis.low_cash_flow_months[:4])}.",
                )
            )
        if goal is not None and analysis.weighted_net_yield_to_maturity < goal.target_yield:
            items.append(
                InboxItem(
                    severity="medium",
                    category="goal",
                    portfolio_id=saved.portfolio_id,
                    title="Доходность ниже цели",
                    message=(
                        f"{saved.name}: net YTM {analysis.weighted_net_yield_to_maturity:.1%} "
                        f"ниже цели {goal.target_yield:.1%}."
                    ),
                )
            )

    if rating_changes:
        for change in rating_changes:
            direction = "понижен" if change.new_rating.rank < change.old_rating.rank else "повышен"
            severity = "high" if change.new_rating.rank < change.old_rating.rank else "info"
            items.append(
                InboxItem(
                    severity=severity,
                    category="rating_change",
                    portfolio_id="",
                    title=f"Рейтинг {change.ticker} {direction}",
                    message=(
                        f"{change.ticker}: рейтинг {direction} с {change.old_rating.value} "
                        f"до {change.new_rating.value}."
                    ),
                    event_date=change.as_of,
                )
            )

    if deviation_events:
        for event in deviation_events:
            severity = "high" if "issuer" in event.event_type else "medium"
            items.append(
                InboxItem(
                    severity=severity,
                    category=event.event_type,
                    portfolio_id="",
                    title=event.event_type.replace("deviation_", "Отклонение: "),
                    message=event.message,
                    event_date=event.date,
                )
            )

    severity_order = {"high": 0, "medium": 1, "info": 2}
    return sorted(
        items,
        key=lambda item: (severity_order.get(item.severity, 3), item.event_date or date.max),
    )
