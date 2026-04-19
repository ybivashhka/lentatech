from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from math import floor

from bond_portfolio_service.market_data.domain.models import Bond
from bond_portfolio_service.portfolio.application.cash_flow import (
    build_coupon_cash_flow,
    monthly_cash_flow,
)
from bond_portfolio_service.portfolio.application.metrics import weighted_net_conservative_yield
from bond_portfolio_service.portfolio.domain.calculations import (
    approximate_net_yield_to_maturity,
    approximate_yield_to_maturity,
    conservative_net_yield,
    conservative_yield,
    coupon_yield,
)
from bond_portfolio_service.portfolio.domain.models import (
    CashFlowItem,
    Portfolio,
    PortfolioPosition,
    RiskFlag,
)
from bond_portfolio_service.portfolio.domain.risk import detect_risk_flags
from bond_portfolio_service.screening.application.ports import BondFilter
from bond_portfolio_service.screening.domain.criteria import ScreeningCriteria
from bond_portfolio_service.shared.domain.errors import DomainError


@dataclass(frozen=True)
class BondSelectionReason:
    isin: str
    reason: str


@dataclass(frozen=True)
class PortfolioBuildResult:
    portfolio: Portfolio
    reasons: list[BondSelectionReason]
    risk_flags: list[RiskFlag]
    coupon_calendar: list[CashFlowItem]
    monthly_cash_flow: dict[str, float]
    forecast_yield: float
    forecast_net_yield: float
    conservative_yield: float
    conservative_net_yield: float


class PortfolioBuilder:
    def __init__(self, screener: BondFilter) -> None:
        self._screener = screener

    def build(
        self,
        bonds: Sequence[Bond],
        criteria: ScreeningCriteria,
        as_of: date,
    ) -> PortfolioBuildResult:
        candidates = self._screener.filter(bonds, criteria, as_of)
        if not candidates:
            raise DomainError(
                "Нет облигаций, которые проходят выбранные параметры и фильтр качества. "
                "Попробуйте снизить целевую доходность, увеличить горизонт или выбрать рейтинг NR."
            )

        positions, reasons = _allocate_positions(candidates, criteria, as_of)

        if not positions:
            raise DomainError("Сумма инвестирования слишком мала для выбранных инструментов.")

        positions = _enforce_issuer_share_limit(positions, criteria.max_issuer_share)
        portfolio = Portfolio(positions=positions)
        coupon_calendar = build_coupon_cash_flow(portfolio, as_of)
        return PortfolioBuildResult(
            portfolio=portfolio,
            reasons=reasons,
            risk_flags=detect_risk_flags(portfolio, as_of, criteria.max_issuer_share),
            coupon_calendar=coupon_calendar,
            monthly_cash_flow=monthly_cash_flow(coupon_calendar),
            forecast_yield=portfolio.weighted_ytm(as_of),
            forecast_net_yield=_weighted_net_yield(portfolio, criteria, as_of),
            conservative_yield=portfolio.weighted_conservative_yield(as_of),
            conservative_net_yield=weighted_net_conservative_yield(portfolio, criteria, as_of),
        )


def explain_yield_breakdown(bond: Bond, as_of: date) -> dict[str, float]:
    return {
        "coupon_yield": coupon_yield(bond),
        "yield_to_maturity": approximate_yield_to_maturity(bond, as_of),
        "conservative_yield": conservative_yield(bond, as_of),
    }


def _enforce_issuer_share_limit(
    positions: list[PortfolioPosition],
    max_issuer_share: float,
) -> list[PortfolioPosition]:
    adjusted = positions[:]
    max_iterations = sum(position.quantity for position in adjusted)

    for _ in range(max_iterations):
        portfolio = Portfolio(adjusted)
        issuer_shares = portfolio.issuer_shares()
        if not issuer_shares:
            break
        issuer, share = max(issuer_shares.items(), key=lambda item: item[1])
        if share <= max_issuer_share:
            return adjusted

        issuer_position_indexes = [
            index for index, position in enumerate(adjusted) if position.bond.issuer == issuer
        ]
        if len(adjusted) == len(issuer_position_indexes):
            return adjusted

        index_to_reduce = max(
            issuer_position_indexes,
            key=lambda index: adjusted[index].market_value,
        )
        position = adjusted[index_to_reduce]
        if position.quantity == 1:
            adjusted.pop(index_to_reduce)
        else:
            adjusted[index_to_reduce] = PortfolioPosition(
                bond=position.bond,
                quantity=position.quantity - 1,
            )
        if not adjusted:
            break

    return adjusted


def _weighted_net_yield(
    portfolio: Portfolio,
    criteria: ScreeningCriteria,
    as_of: date,
) -> float:
    if portfolio.market_value <= 0:
        return 0.0
    return sum(
        position.market_value
        / portfolio.market_value
        * approximate_net_yield_to_maturity(
            position.bond,
            as_of,
            criteria.tax_rate,
            criteria.commission_rate,
        )
        for position in portfolio.positions
    )


def _allocate_positions(
    candidates: Sequence[Bond],
    criteria: ScreeningCriteria,
    as_of: date,
) -> tuple[list[PortfolioPosition], list[BondSelectionReason]]:
    remaining_cash = criteria.investment_amount
    issuer_allocations: dict[str, float] = {}
    positions: list[PortfolioPosition] = []
    reasons: list[BondSelectionReason] = []

    for bond in candidates:
        issuer_limit = criteria.investment_amount * criteria.max_issuer_share
        issuer_allocated = issuer_allocations.get(bond.issuer, 0.0)
        allowed_for_issuer = max(issuer_limit - issuer_allocated, 0.0)
        allocatable_cash = min(remaining_cash, allowed_for_issuer)
        quantity = floor(allocatable_cash / bond.dirty_price)
        if quantity <= 0:
            continue

        position = PortfolioPosition(bond=bond, quantity=quantity)
        positions.append(position)
        issuer_allocations[bond.issuer] = issuer_allocated + position.market_value
        remaining_cash -= position.market_value
        reasons.append(_selection_reason(bond, criteria, as_of))

        if remaining_cash < min(candidate.dirty_price for candidate in candidates):
            break

    return positions, reasons


def _selection_reason(
    bond: Bond,
    criteria: ScreeningCriteria,
    as_of: date,
) -> BondSelectionReason:
    net_conservative = conservative_net_yield(
        bond,
        as_of,
        criteria.tax_rate,
        criteria.commission_rate,
    )
    return BondSelectionReason(
        isin=bond.isin,
        reason=(
            f"{bond.ticker}: net conservative yield "
            f"{net_conservative:.1%}, "
            f"рейтинг {bond.rating.value}, ликвидность {bond.liquidity_score:.0%}."
        ),
    )
