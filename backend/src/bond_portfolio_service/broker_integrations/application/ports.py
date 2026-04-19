from typing import Protocol

from bond_portfolio_service.portfolio.domain.models import Portfolio


class BrokerPortfolioGateway(Protocol):
    def get_portfolio(self, user_id: str) -> Portfolio:
        """Return user portfolio from broker adapter layer."""
