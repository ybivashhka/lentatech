from __future__ import annotations

from dataclasses import asdict
from datetime import date

from fastapi import APIRouter, Depends, HTTPException

from bond_portfolio_service.ai_assistant.application.explainer import PortfolioExplainer
from bond_portfolio_service.auth.dependencies import get_current_active_user
from bond_portfolio_service.auth.models import User
from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.portfolio.application.analyze_portfolio import PortfolioAnalyzer
from bond_portfolio_service.portfolio.application.build_portfolio import PortfolioBuilder
from bond_portfolio_service.portfolio.application.dashboard import DashboardBuilder
from bond_portfolio_service.portfolio.application.ports import SavedPortfolioRepository
from bond_portfolio_service.portfolio.domain.models import Portfolio
from bond_portfolio_service.presentation.api.mappers import (
    criteria_from_payload,
    portfolio_from_positions,
)
from bond_portfolio_service.presentation.api.schemas import (
    AssistantQuestionIn,
    PositionIn,
    ScreeningCriteriaIn,
)
from bond_portfolio_service.rebalancing.application.rebalance import Rebalancer
from bond_portfolio_service.screening.application.screener import BondScreener
from bond_portfolio_service.shared.domain.errors import DomainError
from bond_portfolio_service.stress_test.application.stress import StressTester
from bond_portfolio_service.users.application.ports import UserGoalRepository


def create_ai_assistant_router(
    bond_repository: BondRepository,
    saved_portfolio_repository: SavedPortfolioRepository,
    user_goal_repository: UserGoalRepository,
    portfolio_analyzer: PortfolioAnalyzer,
    explainer: PortfolioExplainer,
) -> APIRouter:
    router = APIRouter(prefix="/ai-assistant", tags=["ai-assistant"])
    dashboard_builder = DashboardBuilder()
    screener = BondScreener()
    portfolio_builder = PortfolioBuilder(screener)
    stress_tester = StressTester()
    rebalancer = Rebalancer(portfolio_builder)

    def _resolve_user_id(payload_user_id: str | None, current_user: User) -> str:
        resolved_user_id = str(current_user.id)
        if payload_user_id and payload_user_id not in {"demo-user", resolved_user_id}:
            raise HTTPException(status_code=403, detail="Cannot access another user's assistant context.")
        return resolved_user_id

    def _get_user_portfolios(user_id: str) -> tuple[list, list, date]:
        saved_portfolios = [
            saved_portfolio_repository.get(summary.portfolio_id, user_id)
            for summary in saved_portfolio_repository.list_for_user(user_id)
        ]
        analyses = []
        for saved in saved_portfolios:
            portfolio = portfolio_from_positions(
                [
                    PositionIn(isin=position.isin, quantity=position.quantity)
                    for position in saved.positions
                ],
                bond_repository,
            )
            analyses.append(
                portfolio_analyzer.analyze(
                    portfolio,
                    saved.as_of,
                    saved.max_issuer_share,
                    saved.tax_rate,
                    saved.commission_rate,
                )
            )
        as_of = saved_portfolios[0].as_of if saved_portfolios else date.today()
        return saved_portfolios, analyses, as_of

    def _portfolio_from_saved(saved) -> Portfolio:
        return portfolio_from_positions(
            [
                PositionIn(isin=position.isin, quantity=position.quantity)
                for position in saved.positions
            ],
            bond_repository,
        )

    @router.post("/ask")
    def ask(
        payload: AssistantQuestionIn,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        resolved_user_id = _resolve_user_id(payload.user_id, current_user)
        saved_portfolios, analyses, as_of = _get_user_portfolios(resolved_user_id)
        summary = dashboard_builder.build(
            resolved_user_id,
            saved_portfolios,
            analyses,
            as_of,
            user_goal_repository.get(resolved_user_id),
        )
        response = explainer.answer_dashboard_question(payload.question, summary)
        return _response_to_dict(response)

    @router.post("/explain-selection")
    def explain_selection(payload: ScreeningCriteriaIn) -> dict[str, object]:
        try:
            criteria = criteria_from_payload(payload)
            bonds = list(bond_repository.list_bonds())
            result = portfolio_builder.build(bonds, criteria, payload.as_of)
            response = explainer.explain_build_result(result)
            return _response_to_dict(response)
        except DomainError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @router.post("/explain-risk")
    def explain_risk(
        payload: AssistantQuestionIn,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        resolved_user_id = _resolve_user_id(payload.user_id, current_user)
        _, analyses, as_of = _get_user_portfolios(resolved_user_id)
        if not analyses:
            return {
                "answer": "Нет сохраненных портфелей для анализа рисков.",
                "facts": [],
                "context_type": "risk_analysis",
            }
        response = explainer.explain_portfolio_risk(analyses[0], as_of)
        return _response_to_dict(response)

    @router.post("/suggest-yield-improvement")
    def suggest_yield_improvement(
        payload: AssistantQuestionIn,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        resolved_user_id = _resolve_user_id(payload.user_id, current_user)
        _, analyses, as_of = _get_user_portfolios(resolved_user_id)
        if not analyses:
            return {
                "answer": "Нет сохраненных портфелей для анализа.",
                "facts": [],
                "context_type": "yield_improvement",
            }
        bonds = list(bond_repository.list_bonds())
        response = explainer.suggest_yield_improvement(analyses[0], bonds, as_of)
        return _response_to_dict(response)

    @router.post("/explain-term")
    def explain_term(payload: AssistantQuestionIn) -> dict[str, object]:
        response = explainer.explain_term(payload.question)
        return _response_to_dict(response)

    @router.post("/interpret-rebalance")
    def interpret_rebalance(
        payload: ScreeningCriteriaIn,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        try:
            criteria = criteria_from_payload(payload)
            bonds = list(bond_repository.list_bonds())
            saved_portfolios, _, _ = _get_user_portfolios(str(current_user.id))
            if not saved_portfolios:
                return {
                    "answer": "Нет сохраненных портфелей для ребалансировки.",
                    "facts": [],
                    "context_type": "rebalance_interpretation",
                }
            current = _portfolio_from_saved(saved_portfolios[0])
            result = rebalancer.compare_to_target(current, bonds, criteria, payload.as_of)
            response = explainer.interpret_rebalance(result)
            return _response_to_dict(response)
        except DomainError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @router.post("/interpret-stress-test")
    def interpret_stress_test(
        payload: AssistantQuestionIn,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        resolved_user_id = _resolve_user_id(payload.user_id, current_user)
        saved_portfolios, _, as_of = _get_user_portfolios(resolved_user_id)
        if not saved_portfolios:
            return {
                "answer": "Нет сохраненных портфелей для стресс-теста.",
                "facts": [],
                "context_type": "stress_test_interpretation",
            }
        portfolio = _portfolio_from_saved(saved_portfolios[0])
        result = stress_tester.run(portfolio, as_of)
        response = explainer.interpret_stress_test(result)
        return _response_to_dict(response)

    return router


def _response_to_dict(response) -> dict[str, object]:
    facts_serialized = []
    for fact in response.facts:
        facts_serialized.append(asdict(fact))
    return {
        "answer": response.answer,
        "facts": facts_serialized,
        "context_type": response.context_type,
    }
