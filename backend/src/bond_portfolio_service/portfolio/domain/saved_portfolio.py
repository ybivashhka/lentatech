from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime

from bond_portfolio_service.shared.domain.errors import ValidationError


@dataclass(frozen=True)
class SavedPortfolioPosition:
    isin: str
    quantity: int

    def __post_init__(self) -> None:
        if not self.isin:
            raise ValidationError("Saved portfolio position ISIN is required.")
        if self.quantity <= 0:
            raise ValidationError("Saved portfolio position quantity must be positive.")


@dataclass(frozen=True)
class SavedPortfolio:
    portfolio_id: str
    user_id: str
    name: str
    positions: tuple[SavedPortfolioPosition, ...]
    as_of: date
    max_issuer_share: float
    tax_rate: float
    commission_rate: float
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class SavedPortfolioSummary:
    portfolio_id: str
    user_id: str
    name: str
    positions_count: int
    as_of: date
    updated_at: datetime
