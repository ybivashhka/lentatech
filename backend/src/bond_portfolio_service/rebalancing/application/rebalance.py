from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from typing import Protocol

from bond_portfolio_service.market_data.domain.models import Bond
from bond_portfolio_service.portfolio.application.build_portfolio import PortfolioBuildResult
from bond_portfolio_service.portfolio.application.metrics import weighted_net_conservative_yield
from bond_portfolio_service.portfolio.application.cash_flow import (
    build_net_cash_flow,
    monthly_cash_flow_series,
)
from bond_portfolio_service.portfolio.domain.models import Portfolio
from bond_portfolio_service.screening.domain.criteria import ScreeningCriteria


@dataclass(frozen=True)
class RebalanceAction:
    action: str
    isin: str
    ticker: str
    quantity_delta: int
    reason: str


@dataclass(frozen=True)
class RebalanceResult:
    actions: list[RebalanceAction]
    current_yield: float
    target_yield: float
    current_risk_duration: float
    target_risk_duration: float
    current_monthly_cash_flow: dict[str, float]
    target_monthly_cash_flow: dict[str, float]


class PortfolioBuildService(Protocol):
    def build(
        self,
        bonds: Sequence[Bond],
        criteria: ScreeningCriteria,
        as_of: date,
    ) -> PortfolioBuildResult:
        ...


class Rebalancer:
    def __init__(self, portfolio_builder: PortfolioBuildService) -> None:
        self._portfolio_builder = portfolio_builder

    def compare_to_target(
        self,
        current: Portfolio,
        market_bonds: list[Bond],
        criteria: ScreeningCriteria,
        as_of: date,
    ) -> RebalanceResult:
        target = self._portfolio_builder.build(market_bonds, criteria, as_of).portfolio
        current_by_isin = {position.bond.isin: position for position in current.positions}
        target_by_isin = {position.bond.isin: position for position in target.positions}

        actions: list[RebalanceAction] = []
        for isin, target_position in target_by_isin.items():
            current_position = current_by_isin.get(isin)
            current_quantity = current_position.quantity if current_position is not None else 0
            delta = target_position.quantity - current_quantity
            if delta > 0:
                actions.append(
                    RebalanceAction(
                        action="buy",
                        isin=isin,
                        ticker=target_position.bond.ticker,
                        quantity_delta=delta,
                        reason="Бумага нужна для приближения к целевым параметрам.",
                    )
                )
            elif delta < 0:
                actions.append(
                    RebalanceAction(
                        action="trim",
                        isin=isin,
                        ticker=target_position.bond.ticker,
                        quantity_delta=delta,
                        reason="Текущая позиция выше целевой доли.",
                    )
                )

        for isin, current_position in current_by_isin.items():
            if isin not in target_by_isin:
                actions.append(
                    RebalanceAction(
                        action="replace",
                        isin=isin,
                        ticker=current_position.bond.ticker,
                        quantity_delta=-current_position.quantity,
                        reason=(
                            "Бумага не проходит текущий скрининг "
                            "или ухудшает структуру портфеля."
                        ),
                    )
                )

        return RebalanceResult(
            actions=actions,
            current_yield=weighted_net_conservative_yield(current, criteria, as_of),
            target_yield=weighted_net_conservative_yield(target, criteria, as_of),
            current_risk_duration=current.weighted_duration(as_of),
            target_risk_duration=target.weighted_duration(as_of),
            current_monthly_cash_flow=monthly_cash_flow_series(
                build_net_cash_flow(current, as_of, criteria.tax_rate),
                as_of,
            ),
            target_monthly_cash_flow=monthly_cash_flow_series(
                build_net_cash_flow(target, as_of, criteria.tax_rate),
                as_of,
            ),
        )
