from __future__ import annotations

from collections.abc import Sequence
from datetime import date
from typing import Protocol

from bond_portfolio_service.market_data.domain.models import Bond
from bond_portfolio_service.screening.domain.criteria import ScreeningCriteria


class BondFilter(Protocol):
    def filter(self, bonds: Sequence[Bond], criteria: ScreeningCriteria, as_of: date) -> list[Bond]:
        """Return bonds that match screening criteria."""
