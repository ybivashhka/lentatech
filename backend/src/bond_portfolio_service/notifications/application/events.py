from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta

from bond_portfolio_service.market_data.domain.models import Bond, Rating
from bond_portfolio_service.portfolio.application.cash_flow import build_coupon_cash_flow
from bond_portfolio_service.portfolio.domain.models import Portfolio


@dataclass(frozen=True)
class PortfolioEvent:
    date: date
    event_type: str
    isin: str
    message: str


@dataclass(frozen=True)
class RatingChange:
    isin: str
    ticker: str
    old_rating: Rating
    new_rating: Rating
    as_of: date


class EventDetector:
    def upcoming_events(
        self,
        portfolio: Portfolio,
        as_of: date,
        horizon_days: int = 180,
    ) -> list[PortfolioEvent]:
        until = as_of + timedelta(days=horizon_days)
        events: list[PortfolioEvent] = []
        coupon_events_by_key: set[tuple[date, str]] = set()
        for item in build_coupon_cash_flow(portfolio, as_of):
            if item.date > until:
                break
            coupon_events_by_key.add((item.date, item.isin))
            events.append(
                PortfolioEvent(
                    date=item.date,
                    event_type="coupon",
                    isin=item.isin,
                    message=f"{item.isin}: ожидается купон {item.amount:.2f}.",
                )
            )
        for position in portfolio.positions:
            bond = position.bond
            if (bond.maturity_date, bond.isin) in coupon_events_by_key:
                coupon_events_by_key.remove((bond.maturity_date, bond.isin))
            if bond.nearest_offer_date is not None and as_of <= bond.nearest_offer_date <= until:
                events.append(
                    PortfolioEvent(
                        date=bond.nearest_offer_date,
                        event_type="offer",
                        isin=bond.isin,
                        message=f"{bond.ticker}: приближается дата оферты.",
                    )
                )
            if as_of <= bond.maturity_date <= until:
                events.append(
                    PortfolioEvent(
                        date=bond.maturity_date,
                        event_type="maturity",
                        isin=bond.isin,
                        message=f"{bond.ticker}: приближается погашение.",
                    )
                )
        return sorted(events, key=lambda item: item.date)

    def detect_rating_changes(
        self,
        current_bonds: list[Bond],
        previous_ratings: dict[str, Rating],
        as_of: date,
    ) -> list[RatingChange]:
        changes: list[RatingChange] = []
        for bond in current_bonds:
            previous = previous_ratings.get(bond.isin)
            if previous is None or previous == bond.rating:
                continue
            changes.append(
                RatingChange(
                    isin=bond.isin,
                    ticker=bond.ticker,
                    old_rating=previous,
                    new_rating=bond.rating,
                    as_of=as_of,
                )
            )
        return changes

    def detect_portfolio_deviation(
        self,
        portfolio: Portfolio,
        max_issuer_share: float,
        target_duration: float | None,
        target_yield: float | None,
        as_of: date,
    ) -> list[PortfolioEvent]:
        deviations: list[PortfolioEvent] = []
        for issuer, share in portfolio.issuer_shares().items():
            if share > max_issuer_share:
                deviations.append(
                    PortfolioEvent(
                        date=as_of,
                        event_type="deviation_issuer_concentration",
                        isin="",
                        message=(
                            f"Доля эмитента {issuer} ({share:.1%}) превышает лимит {max_issuer_share:.1%}."
                        ),
                    )
                )

        if target_duration is not None:
            current_duration = portfolio.weighted_duration(as_of)
            duration_deviation = abs(current_duration - target_duration) / max(target_duration, 0.1)
            if duration_deviation > 0.25:
                deviations.append(
                    PortfolioEvent(
                        date=as_of,
                        event_type="deviation_duration",
                        isin="",
                        message=(
                            f"Duration портфеля ({current_duration:.1f}) отклоняется от цели "
                            f"({target_duration:.1f}) более чем на 25%."
                        ),
                    )
                )

        if target_yield is not None:
            current_yield = portfolio.weighted_conservative_yield(as_of)
            if current_yield < target_yield * 0.85:
                deviations.append(
                    PortfolioEvent(
                        date=as_of,
                        event_type="deviation_yield",
                        isin="",
                        message=(
                            f"Консервативная доходность ({current_yield:.1%}) ниже "
                            f"85% от целевой ({target_yield:.1%})."
                        ),
                    )
                )

        return deviations
