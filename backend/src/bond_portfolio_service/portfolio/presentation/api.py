from __future__ import annotations

from dataclasses import asdict
from datetime import date

from fastapi import APIRouter, Depends, HTTPException

from bond_portfolio_service.ai_assistant.application.explainer import PortfolioExplainer
from bond_portfolio_service.auth.dependencies import get_current_active_user
from bond_portfolio_service.auth.models import User
from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.portfolio.application.analyze_portfolio import (
    PortfolioAnalysisResult,
    PortfolioAnalyzer,
)
from bond_portfolio_service.portfolio.application.build_portfolio import PortfolioBuilder
from bond_portfolio_service.portfolio.application.dashboard import (
    DashboardBuilder,
    DashboardSummary,
)
from bond_portfolio_service.portfolio.domain.calculations import (
    approximate_yield_to_maturity,
    modified_duration_years,
)
from bond_portfolio_service.portfolio.domain.models import PortfolioPosition
from bond_portfolio_service.portfolio.application.ports import SavedPortfolioRepository
from bond_portfolio_service.portfolio.domain.saved_portfolio import (
    SavedPortfolio,
    SavedPortfolioPosition,
)
from bond_portfolio_service.presentation.api.mappers import (
    criteria_from_payload,
    portfolio_from_positions,
)
from bond_portfolio_service.presentation.api.schemas import (
    PortfolioAnalysisIn,
    PositionIn,
    SavedPortfolioIn,
    ScreeningCriteriaIn,
)
from bond_portfolio_service.shared.domain.errors import DomainError
from bond_portfolio_service.users.application.ports import UserGoalRepository
from bond_portfolio_service.users.domain.models import UserGoal


def create_portfolio_router(
    bond_repository: BondRepository,
    saved_portfolio_repository: SavedPortfolioRepository,
    user_goal_repository: UserGoalRepository,
    portfolio_builder: PortfolioBuilder,
    portfolio_analyzer: PortfolioAnalyzer,
    explainer: PortfolioExplainer,
) -> APIRouter:
    router = APIRouter(prefix="/portfolio", tags=["portfolio"])
    dashboard_builder = DashboardBuilder()

    def _is_foreign_user_id(requested_user_id: str | None, resolved_user_id: str) -> bool:
        return bool(requested_user_id and requested_user_id not in {"demo-user", resolved_user_id})

    @router.post("/build")
    def build_portfolio(payload: ScreeningCriteriaIn) -> dict[str, object]:
        try:
            criteria = criteria_from_payload(payload)
            result = portfolio_builder.build(bond_repository.list_bonds(), criteria, payload.as_of)
            return {
                "total_market_value": result.portfolio.market_value,
                "positions": [
                    _build_position_to_dict(
                        position,
                        result.portfolio.market_value,
                        payload.as_of,
                    )
                    for position in result.portfolio.positions
                ],
                "forecast_yield": result.forecast_yield,
                "forecast_net_yield": result.forecast_net_yield,
                "conservative_yield": result.conservative_yield,
                "conservative_net_yield": result.conservative_net_yield,
                "reasons": [asdict(reason) for reason in result.reasons],
                "risk_flags": [asdict(flag) for flag in result.risk_flags],
                "monthly_cash_flow": result.monthly_cash_flow,
                "assistant_explanation": explainer.explain_build_result(result),
            }
        except DomainError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @router.post("/saved")
    def save_portfolio(
        payload: SavedPortfolioIn,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        user_id = str(current_user.id)
        if _is_foreign_user_id(payload.user_id, user_id):
            raise HTTPException(status_code=403, detail="Cannot save portfolio for another user.")
        try:
            saved = saved_portfolio_repository.save(
                user_id=user_id,
                name=payload.name,
                positions=[
                    SavedPortfolioPosition(isin=position.isin, quantity=position.quantity)
                    for position in payload.positions
                ],
                as_of=payload.as_of,
                max_issuer_share=payload.max_issuer_share,
                tax_rate=payload.tax_rate,
                commission_rate=payload.commission_rate,
                portfolio_id=payload.portfolio_id,
            )
            return _saved_portfolio_to_dict(saved)
        except DomainError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @router.get("/saved")
    def list_saved_portfolios(
        user_id: str | None = None,
        current_user: User = Depends(get_current_active_user),
    ) -> list[dict[str, object]]:
        resolved_user_id = str(current_user.id)
        if _is_foreign_user_id(user_id, resolved_user_id):
            raise HTTPException(status_code=403, detail="Cannot read another user's portfolios.")
        return [asdict(summary) for summary in saved_portfolio_repository.list_for_user(resolved_user_id)]

    @router.get("/dashboard")
    def dashboard(
        user_id: str | None = None,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        resolved_user_id = str(current_user.id)
        if _is_foreign_user_id(user_id, resolved_user_id):
            raise HTTPException(status_code=403, detail="Cannot read another user's dashboard.")
        saved_portfolios = [
            saved_portfolio_repository.get(summary.portfolio_id, resolved_user_id)
            for summary in saved_portfolio_repository.list_for_user(resolved_user_id)
        ]
        analyses = [
            _analyze_saved(saved, bond_repository, portfolio_analyzer)
            for saved in saved_portfolios
        ]
        as_of = saved_portfolios[0].as_of if saved_portfolios else date.today()
        return _dashboard_to_dict(
            dashboard_builder.build(
                resolved_user_id,
                saved_portfolios,
                analyses,
                as_of,
                user_goal_repository.get(resolved_user_id),
            )
        )

    @router.get("/saved/{portfolio_id}")
    def get_saved_portfolio(
        portfolio_id: str,
        user_id: str | None = None,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        resolved_user_id = str(current_user.id)
        if _is_foreign_user_id(user_id, resolved_user_id):
            raise HTTPException(status_code=403, detail="Cannot read another user's portfolio.")
        try:
            return _saved_portfolio_to_dict(saved_portfolio_repository.get(portfolio_id, resolved_user_id))
        except DomainError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @router.get("/saved/{portfolio_id}/analysis")
    def analyze_saved_portfolio(
        portfolio_id: str,
        user_id: str | None = None,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        resolved_user_id = str(current_user.id)
        if _is_foreign_user_id(user_id, resolved_user_id):
            raise HTTPException(status_code=403, detail="Cannot analyze another user's portfolio.")
        try:
            saved = saved_portfolio_repository.get(portfolio_id, resolved_user_id)
            payload_positions = [
                PositionIn(isin=position.isin, quantity=position.quantity)
                for position in saved.positions
            ]
            portfolio = portfolio_from_positions(payload_positions, bond_repository)
            result = portfolio_analyzer.analyze(
                portfolio,
                saved.as_of,
                saved.max_issuer_share,
                saved.tax_rate,
                saved.commission_rate,
            )
            return {
                "saved_portfolio": _saved_portfolio_to_dict(saved),
                "analysis": _analysis_to_dict(result),
            }
        except DomainError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @router.post("/analyze")
    def analyze_portfolio(payload: PortfolioAnalysisIn) -> dict[str, object]:
        try:
            portfolio = portfolio_from_positions(payload.positions, bond_repository)
            result = portfolio_analyzer.analyze(
                portfolio,
                payload.as_of,
                payload.max_issuer_share,
                payload.tax_rate,
                payload.commission_rate,
            )
            return _analysis_to_dict(result)
        except DomainError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    return router


def _build_position_to_dict(
    position: PortfolioPosition,
    total_market_value: float,
    as_of: date,
) -> dict[str, object]:
    bond = position.bond
    return {
        "asset_type": "bond",
        "isin": bond.isin,
        "ticker": bond.ticker,
        "name": bond.name,
        "issuer": bond.issuer,
        "sector": _infer_sector(bond.name),
        "rating": bond.rating.value,
        "quantity": position.quantity,
        "market_value": position.market_value,
        "weight": position.market_value / total_market_value if total_market_value > 0 else 0,
        "ytm": approximate_yield_to_maturity(bond, as_of),
        "duration": modified_duration_years(bond, as_of),
        "liquidity_score": bond.liquidity_score,
    }


def _infer_sector(name: str) -> str:
    lower = name.lower()
    if "офз" in lower:
        return "Государственные"
    if any(token in lower for token in ("сбер", "втб", "альфа")):
        return "Финансы"
    if any(token in lower for token in ("газпром", "роснефть", "лукойл", "татнефть")):
        return "Нефть и газ"
    if any(token in lower for token in ("мтс", "мегафон", "ростелеком")):
        return "Телеком"
    if any(token in lower for token in ("ржд", "аэрофлот")):
        return "Транспорт"
    if any(token in lower for token in ("русгидро", "интер рао")):
        return "Энергетика"
    return "Прочее"


def _analyze_saved(
    saved: SavedPortfolio,
    bond_repository: BondRepository,
    portfolio_analyzer: PortfolioAnalyzer,
) -> PortfolioAnalysisResult:
    payload_positions = [
        PositionIn(isin=position.isin, quantity=position.quantity)
        for position in saved.positions
    ]
    portfolio = portfolio_from_positions(payload_positions, bond_repository)
    return portfolio_analyzer.analyze(
        portfolio,
        saved.as_of,
        saved.max_issuer_share,
        saved.tax_rate,
        saved.commission_rate,
    )


def _analysis_to_dict(result: PortfolioAnalysisResult) -> dict[str, object]:
    return {
        "market_value": result.market_value,
        "weighted_yield_to_maturity": result.weighted_yield_to_maturity,
        "weighted_net_yield_to_maturity": result.weighted_net_yield_to_maturity,
        "weighted_conservative_yield": result.weighted_conservative_yield,
        "weighted_net_conservative_yield": result.weighted_net_conservative_yield,
        "money_weighted_return": result.money_weighted_return,
        "weighted_duration": result.weighted_duration,
        "issuer_shares": result.issuer_shares,
        "positions": [asdict(position) for position in result.positions],
        "risk_flags": [asdict(flag) for flag in result.risk_flags],
        "cash_flow_events": [asdict(item) for item in result.coupon_calendar],
        "monthly_cash_flow": result.monthly_cash_flow,
        "low_cash_flow_months": result.low_cash_flow_months,
        "expected_tax_amount": result.expected_tax_amount,
        "expected_principal_amount": result.expected_principal_amount,
        "events": [asdict(event) for event in result.events],
    }


def _dashboard_to_dict(summary: DashboardSummary) -> dict[str, object]:
    return {
        "user_id": summary.user_id,
        "portfolios_count": summary.portfolios_count,
        "total_market_value": summary.total_market_value,
        "weighted_net_yield_to_maturity": summary.weighted_net_yield_to_maturity,
        "money_weighted_return": summary.money_weighted_return,
        "weighted_duration": summary.weighted_duration,
        "risk_flags_count": summary.risk_flags_count,
        "high_risk_flags_count": summary.high_risk_flags_count,
        "expected_tax_amount": summary.expected_tax_amount,
        "expected_principal_amount": summary.expected_principal_amount,
        "goal": _goal_to_dict(summary.goal),
        "goal_gap": summary.goal_gap,
        "issuer_allocation": summary.issuer_allocation,
        "rating_allocation": summary.rating_allocation,
        "monthly_cash_flow": summary.monthly_cash_flow,
        "upcoming_events": [asdict(event) for event in summary.upcoming_events],
        "recommendations": summary.recommendations,
        "portfolios": [asdict(portfolio) for portfolio in summary.portfolios],
    }


def _goal_to_dict(goal: UserGoal | None) -> dict[str, object] | None:
    if goal is None:
        return None
    return {
        "user_id": goal.user_id,
        "investment_amount": goal.investment_amount,
        "investment_horizon_years": goal.investment_horizon_years,
        "target_yield": goal.target_yield,
        "min_rating": goal.min_rating.value,
        "max_issuer_share": goal.max_issuer_share,
        "tax_rate": goal.tax_rate,
        "commission_rate": goal.commission_rate,
    }


def _saved_portfolio_to_dict(saved: SavedPortfolio) -> dict[str, object]:
    return {
        "portfolio_id": saved.portfolio_id,
        "user_id": saved.user_id,
        "name": saved.name,
        "positions": [asdict(position) for position in saved.positions],
        "as_of": saved.as_of,
        "max_issuer_share": saved.max_issuer_share,
        "tax_rate": saved.tax_rate,
        "commission_rate": saved.commission_rate,
        "created_at": saved.created_at,
        "updated_at": saved.updated_at,
    }
