from collections.abc import Sequence
from typing import Protocol

from bond_portfolio_service.market_data.domain.models import Bond, Rating


class BondRepository(Protocol):
    def list_bonds(self) -> Sequence[Bond]:
        """Return available bonds from a market-data source."""


class RatingProvider(Protocol):
    def rating_for(self, issuer: str, isin: str) -> Rating:
        """Return a normalized issuer or instrument rating."""
