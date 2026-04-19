from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from time import time

from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.market_data.domain.models import Bond


@dataclass(frozen=True)
class CacheState:
    bonds: tuple[Bond, ...]
    loaded_at: float


class CachedBondRepository(BondRepository):
    """TTL cache with stale-cache and fallback degradation for unstable market-data sources."""

    def __init__(
        self,
        primary: BondRepository,
        fallback: BondRepository | None = None,
        ttl_seconds: int = 900,
        clock: Callable[[], float] = time,
    ) -> None:
        self._primary = primary
        self._fallback = fallback
        self._ttl_seconds = ttl_seconds
        self._clock = clock
        self._state: CacheState | None = None

    def list_bonds(self) -> Sequence[Bond]:
        if self._state is not None and self._is_fresh(self._state):
            return self._state.bonds

        try:
            bonds = tuple(self._primary.list_bonds())
        except Exception:
            if self._state is not None:
                return self._state.bonds
            if self._fallback is not None:
                return self._fallback.list_bonds()
            raise

        if not bonds and self._fallback is not None:
            bonds = tuple(self._fallback.list_bonds())

        self._state = CacheState(bonds=bonds, loaded_at=self._clock())
        return bonds

    def _is_fresh(self, state: CacheState) -> bool:
        return self._clock() - state.loaded_at <= self._ttl_seconds
