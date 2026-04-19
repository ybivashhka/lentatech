from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter, HTTPException

from bond_portfolio_service.ai_assistant.application.explainer import PortfolioExplainer
from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.presentation.api.mappers import portfolio_from_positions
from bond_portfolio_service.presentation.api.schemas import StressTestIn
from bond_portfolio_service.shared.domain.errors import DomainError
from bond_portfolio_service.stress_test.application.stress import StressTester


def create_stress_test_router(
    bond_repository: BondRepository,
    stress_tester: StressTester,
    explainer: PortfolioExplainer,
) -> APIRouter:
    router = APIRouter(prefix="/portfolio", tags=["stress-test"])

    @router.post("/stress-test")
    def stress_test(payload: StressTestIn) -> dict[str, object]:
        try:
            portfolio = portfolio_from_positions(payload.positions, bond_repository)
            result = stress_tester.run(
                portfolio,
                payload.as_of,
                payload.rate_shock_bps,
                payload.liquidity_haircut,
                payload.rating_downgrade_notches,
                payload.rating_downgrade_haircut,
            )
            return {
                **asdict(result),
                "assistant_explanation": _explain_stress(explainer, result),
            }
        except DomainError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    return router


def _explain_stress(explainer: PortfolioExplainer, result) -> dict[str, object]:
    response = explainer.interpret_stress_test(result)
    return {
        "answer": response.answer,
        "facts": [asdict(f) for f in response.facts],
    }
