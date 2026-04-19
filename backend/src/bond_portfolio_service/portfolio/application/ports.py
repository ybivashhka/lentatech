from __future__ import annotations

from collections.abc import Sequence
from datetime import date
from typing import Protocol

from bond_portfolio_service.portfolio.domain.saved_portfolio import (
    SavedPortfolio,
    SavedPortfolioPosition,
    SavedPortfolioSummary,
)


class SavedPortfolioRepository(Protocol):
    def save(
        self,
        user_id: str,
        name: str,
        positions: Sequence[SavedPortfolioPosition],
        as_of: date,
        max_issuer_share: float,
        tax_rate: float,
        commission_rate: float,
        portfolio_id: str | None = None,
    ) -> SavedPortfolio:
        """Create or update a saved portfolio."""

    def get(self, portfolio_id: str, user_id: str) -> SavedPortfolio:
        """Return saved portfolio for a user."""

    def list_for_user(self, user_id: str) -> Sequence[SavedPortfolioSummary]:
        """Return saved portfolio summaries for a user."""
