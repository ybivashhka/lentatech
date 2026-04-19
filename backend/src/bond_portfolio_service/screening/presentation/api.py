from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter

from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.portfolio.domain.calculations import conservative_yield
from bond_portfolio_service.presentation.api.mappers import criteria_from_payload
from bond_portfolio_service.presentation.api.schemas import ScreeningCriteriaIn
from bond_portfolio_service.screening.application.ports import BondFilter


def create_screening_router(
    bond_repository: BondRepository,
    screener: BondFilter,
) -> APIRouter:
    router = APIRouter(tags=["screening"])

    @router.post("/bonds/screen")
    def screen_bonds(payload: ScreeningCriteriaIn) -> list[dict[str, object]]:
        criteria = criteria_from_payload(payload)
        bonds = screener.filter(bond_repository.list_bonds(), criteria, payload.as_of)
        return [
            {
                **asdict(bond),
                "conservative_yield": conservative_yield(bond, payload.as_of),
            }
            for bond in bonds
        ]

    return router
