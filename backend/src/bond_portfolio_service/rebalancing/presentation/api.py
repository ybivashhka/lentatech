from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter, HTTPException

from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.presentation.api.mappers import (
    criteria_from_payload,
    portfolio_from_positions,
)
from bond_portfolio_service.presentation.api.schemas import RebalanceIn
from bond_portfolio_service.rebalancing.application.rebalance import Rebalancer
from bond_portfolio_service.shared.domain.errors import DomainError


def create_rebalancing_router(
    bond_repository: BondRepository,
    rebalancer: Rebalancer,
) -> APIRouter:
    router = APIRouter(prefix="/portfolio", tags=["rebalancing"])

    @router.post("/rebalance")
    def rebalance(payload: RebalanceIn) -> dict[str, object]:
        try:
            criteria = criteria_from_payload(payload)
            current = portfolio_from_positions(payload.current_positions, bond_repository)
            result = rebalancer.compare_to_target(
                current,
                list(bond_repository.list_bonds()),
                criteria,
                payload.as_of,
            )
            return {
                "actions": [asdict(action) for action in result.actions],
                "current_yield": result.current_yield,
                "target_yield": result.target_yield,
                "current_risk_duration": result.current_risk_duration,
                "target_risk_duration": result.target_risk_duration,
                "current_monthly_cash_flow": result.current_monthly_cash_flow,
                "target_monthly_cash_flow": result.target_monthly_cash_flow,
            }
        except DomainError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    return router
