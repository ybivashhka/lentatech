from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from bond_portfolio_service.auth.dependencies import get_current_active_user
from bond_portfolio_service.auth.models import User
from bond_portfolio_service.presentation.api.schemas import UserGoalIn
from bond_portfolio_service.shared.domain.errors import DomainError
from bond_portfolio_service.users.application.ports import UserGoalRepository
from bond_portfolio_service.users.domain.models import UserGoal


def create_users_router(user_goal_repository: UserGoalRepository) -> APIRouter:
    router = APIRouter(prefix="/users", tags=["users"])

    def guard_user_access(user_id: str, current_user: User) -> None:
        if user_id != str(current_user.id):
            raise HTTPException(status_code=403, detail="Cannot access another user's goals.")

    @router.put("/{user_id}/goal")
    def save_goal(
        user_id: str,
        payload: UserGoalIn,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        guard_user_access(user_id, current_user)
        try:
            goal = user_goal_repository.save(
                UserGoal(
                    user_id=user_id,
                    investment_amount=payload.investment_amount,
                    investment_horizon_years=payload.investment_horizon_years,
                    target_yield=payload.target_yield,
                    min_rating=payload.min_rating,
                    max_issuer_share=payload.max_issuer_share,
                    tax_rate=payload.tax_rate,
                    commission_rate=payload.commission_rate,
                )
            )
            return _goal_to_dict(goal)
        except DomainError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @router.get("/{user_id}/goal")
    def get_goal(
        user_id: str,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        guard_user_access(user_id, current_user)
        goal = user_goal_repository.get(user_id)
        if goal is None:
            raise HTTPException(status_code=404, detail="User goal not configured.")
        return _goal_to_dict(goal)

    return router


def _goal_to_dict(goal: UserGoal) -> dict[str, object]:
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
