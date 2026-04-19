from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from typing import Callable

from bond_portfolio_service.market_data.domain.models import Bond
from bond_portfolio_service.portfolio.domain.calculations import (
    approximate_yield_to_maturity,
    conservative_yield,
    modified_duration_years,
)
from bond_portfolio_service.shared.domain.errors import ValidationError


@dataclass(frozen=True)
class PortfolioPosition:
    bond: Bond
    quantity: int

    def __post_init__(self) -> None:
        if self.quantity <= 0:
            raise ValidationError("Position quantity must be positive.")

    @property
    def market_value(self) -> float:
        return self.bond.dirty_price * self.quantity


@dataclass(frozen=True)
class RiskFlag:
    code: str
    message: str
    severity: str


@dataclass(frozen=True)
class CashFlowItem:
    date: date
    isin: str
    amount: float
    event_type: str
    gross_amount: float = 0.0
    tax_amount: float = 0.0


@dataclass(frozen=True)
class Portfolio:
    positions: Sequence[PortfolioPosition]

    @property
    def market_value(self) -> float:
        return sum(position.market_value for position in self.positions)

    def weighted_ytm(self, as_of: date) -> float:
        return self._weighted_metric(as_of, approximate_yield_to_maturity)

    def weighted_conservative_yield(self, as_of: date) -> float:
        return self._weighted_metric(as_of, conservative_yield)

    def weighted_duration(self, as_of: date) -> float:
        return self._weighted_metric(as_of, modified_duration_years)

    def issuer_shares(self) -> dict[str, float]:
        total = self.market_value
        if total <= 0:
            return {}
        shares: dict[str, float] = {}
        for position in self.positions:
            shares[position.bond.issuer] = shares.get(position.bond.issuer, 0.0) + (
                position.market_value / total
            )
        return shares

    def _weighted_metric(self, as_of: date, metric: Callable[[Bond, date], float]) -> float:
        total = self.market_value
        if total <= 0:
            return 0.0
        weighted = 0.0
        for position in self.positions:
            value_share = position.market_value / total
            weighted += value_share * metric(position.bond, as_of)
        return weighted
