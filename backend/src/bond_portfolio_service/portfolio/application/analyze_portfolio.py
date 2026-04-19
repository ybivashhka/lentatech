from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from bond_portfolio_service.notifications.application.events import EventDetector, PortfolioEvent
from bond_portfolio_service.portfolio.application.cash_flow import (
    build_net_cash_flow,
    low_cash_flow_months,
    monthly_cash_flow_series,
)
from bond_portfolio_service.portfolio.domain.calculations import (
    DEFAULT_COMMISSION_RATE,
    DEFAULT_TAX_RATE,
    approximate_net_yield_to_maturity,
    approximate_yield_to_maturity,
    approximate_yield_to_offer,
    conservative_net_yield,
    conservative_yield,
    coupon_yield,
    modified_duration_years,
    purchase_cost,
    xirr,
    yield_breakdown,
)
from bond_portfolio_service.portfolio.domain.models import (
    CashFlowItem,
    Portfolio,
    PortfolioPosition,
    RiskFlag,
)
from bond_portfolio_service.portfolio.domain.risk import detect_risk_flags


@dataclass(frozen=True)
class PositionAnalytics:
    isin: str
    ticker: str
    issuer: str
    quantity: int
    weight: float
    market_value: float
    coupon_yield: float
    yield_to_maturity: float
    net_yield_to_maturity: float
    yield_to_offer: float | None
    conservative_yield: float
    net_conservative_yield: float
    money_weighted_return: float | None
    duration: float
    rating: str
    liquidity_score: float
    yield_breakdown: dict[str, float | None]


@dataclass(frozen=True)
class PortfolioAnalysisResult:
    market_value: float
    weighted_yield_to_maturity: float
    weighted_net_yield_to_maturity: float
    weighted_conservative_yield: float
    weighted_net_conservative_yield: float
    money_weighted_return: float | None
    weighted_duration: float
    issuer_shares: dict[str, float]
    positions: list[PositionAnalytics]
    risk_flags: list[RiskFlag]
    coupon_calendar: list[CashFlowItem]
    monthly_cash_flow: dict[str, float]
    low_cash_flow_months: list[str]
    expected_tax_amount: float
    expected_principal_amount: float
    events: list[PortfolioEvent]


class PortfolioAnalyzer:
    def __init__(self, event_detector: EventDetector) -> None:
        self._event_detector = event_detector

    def analyze(
        self,
        portfolio: Portfolio,
        as_of: date,
        max_issuer_share: float,
        tax_rate: float = DEFAULT_TAX_RATE,
        commission_rate: float = DEFAULT_COMMISSION_RATE,
    ) -> PortfolioAnalysisResult:
        total_value = portfolio.market_value
        positions = [
            PositionAnalytics(
                isin=position.bond.isin,
                ticker=position.bond.ticker,
                issuer=position.bond.issuer,
                quantity=position.quantity,
                weight=position.market_value / total_value if total_value else 0,
                market_value=position.market_value,
                coupon_yield=coupon_yield(position.bond),
                yield_to_maturity=approximate_yield_to_maturity(position.bond, as_of),
                net_yield_to_maturity=approximate_net_yield_to_maturity(
                    position.bond,
                    as_of,
                    tax_rate,
                    commission_rate,
                ),
                yield_to_offer=approximate_yield_to_offer(position.bond, as_of),
                conservative_yield=conservative_yield(position.bond, as_of),
                net_conservative_yield=conservative_net_yield(
                    position.bond,
                    as_of,
                    tax_rate,
                    commission_rate,
                ),
                money_weighted_return=_position_xirr(
                    portfolio_position=position,
                    as_of=as_of,
                    tax_rate=tax_rate,
                    commission_rate=commission_rate,
                ),
                duration=modified_duration_years(position.bond, as_of),
                rating=position.bond.rating.value,
                liquidity_score=position.bond.liquidity_score,
                yield_breakdown=yield_breakdown(
                    position.bond,
                    as_of,
                    tax_rate,
                    commission_rate,
                ),
            )
            for position in portfolio.positions
        ]
        coupon_calendar = build_net_cash_flow(portfolio, as_of, tax_rate)
        monthly_flow = monthly_cash_flow_series(coupon_calendar, as_of)
        total_purchase_cost = sum(
            purchase_cost(position.bond, commission_rate) * position.quantity
            for position in portfolio.positions
        )
        portfolio_xirr = xirr(
            [(as_of, -total_purchase_cost)]
            + [(item.date, item.amount) for item in coupon_calendar]
        )
        expected_tax_amount = sum(item.tax_amount for item in coupon_calendar)
        expected_principal_amount = sum(
            item.amount for item in coupon_calendar if item.event_type == "maturity"
        )

        return PortfolioAnalysisResult(
            market_value=portfolio.market_value,
            weighted_yield_to_maturity=portfolio.weighted_ytm(as_of),
            weighted_net_yield_to_maturity=sum(
                position.weight * position.net_yield_to_maturity for position in positions
            ),
            weighted_conservative_yield=portfolio.weighted_conservative_yield(as_of),
            weighted_net_conservative_yield=sum(
                position.weight * position.net_conservative_yield for position in positions
            ),
            money_weighted_return=portfolio_xirr,
            weighted_duration=portfolio.weighted_duration(as_of),
            issuer_shares=portfolio.issuer_shares(),
            positions=positions,
            risk_flags=detect_risk_flags(portfolio, as_of, max_issuer_share),
            coupon_calendar=coupon_calendar,
            monthly_cash_flow=monthly_flow,
            low_cash_flow_months=low_cash_flow_months(monthly_flow),
            expected_tax_amount=expected_tax_amount,
            expected_principal_amount=expected_principal_amount,
            events=self._event_detector.upcoming_events(portfolio, as_of),
        )


def _position_xirr(
    portfolio_position: PortfolioPosition,
    as_of: date,
    tax_rate: float,
    commission_rate: float,
) -> float | None:
    initial_outflow = -purchase_cost(portfolio_position.bond, commission_rate) * (
        portfolio_position.quantity
    )
    flows = build_net_cash_flow(Portfolio([portfolio_position]), as_of, tax_rate)
    return xirr([(as_of, initial_outflow)] + [(item.date, item.amount) for item in flows])
