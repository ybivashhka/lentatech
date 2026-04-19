from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from bond_portfolio_service.auth.dependencies import get_current_active_user
from bond_portfolio_service.auth.models import User
from bond_portfolio_service.broker_integrations.application.ports import BrokerPortfolioGateway


def create_broker_router(broker_gateway: BrokerPortfolioGateway) -> APIRouter:
    router = APIRouter(prefix="/broker", tags=["broker-integrations"])

    @router.get("/portfolio")
    def get_broker_portfolio(
        user_id: str | None = None,
        current_user: User = Depends(get_current_active_user),
    ) -> dict[str, object]:
        resolved_user_id = str(current_user.id)
        if user_id and user_id not in {"demo-user", resolved_user_id}:
            raise HTTPException(status_code=403, detail="Cannot read another user's broker data.")
        portfolio = broker_gateway.get_portfolio(resolved_user_id)
        return {
            "user_id": resolved_user_id,
            "source": "demo-broker-adapter",
            "market_value": portfolio.market_value,
            "positions": [
                {
                    "isin": position.bond.isin,
                    "ticker": position.bond.ticker,
                    "quantity": position.quantity,
                    "market_value": position.market_value,
                }
                for position in portfolio.positions
            ],
        }

    return router
