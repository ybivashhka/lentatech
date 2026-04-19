from __future__ import annotations

from datetime import date
from typing import Callable

from bond_portfolio_service.portfolio.domain.calculations import conservative_net_yield
from bond_portfolio_service.portfolio.domain.models import Portfolio, PortfolioPosition
from bond_portfolio_service.screening.domain.criteria import ScreeningCriteria


def weighted_position_metric(
    portfolio: Portfolio,
    metric: Callable[[PortfolioPosition], float],
) -> float:
    if portfolio.market_value <= 0:
        return 0.0
    return sum(
        position.market_value / portfolio.market_value * metric(position)
        for position in portfolio.positions
    )


def weighted_net_conservative_yield(
    portfolio: Portfolio,
    criteria: ScreeningCriteria,
    as_of: date,
) -> float:
    def _position_metric(position: PortfolioPosition) -> float:
        return conservative_net_yield(
            position.bond,
            as_of,
            criteria.tax_rate,
            criteria.commission_rate,
        )

    return weighted_position_metric(portfolio, _position_metric)
