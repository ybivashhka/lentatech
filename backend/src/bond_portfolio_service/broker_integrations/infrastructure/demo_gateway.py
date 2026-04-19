from __future__ import annotations

from bond_portfolio_service.broker_integrations.application.ports import BrokerPortfolioGateway
from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.portfolio.domain.models import Portfolio, PortfolioPosition


class DemoBrokerPortfolioGateway(BrokerPortfolioGateway):
    """Reference broker adapter used when real broker credentials are not configured."""

    def __init__(self, bond_repository: BondRepository) -> None:
        self._bond_repository = bond_repository

    def get_portfolio(self, user_id: str) -> Portfolio:
        bonds_by_isin = {bond.isin: bond for bond in self._bond_repository.list_bonds()}
        preferred_positions = {
            "RU000A105EX7": 12,
            "RU000A104ZK2": 8,
            "RU000A106XYZ": 6,
        }
        positions = [
            PortfolioPosition(bond=bonds_by_isin[isin], quantity=quantity)
            for isin, quantity in preferred_positions.items()
            if isin in bonds_by_isin
        ]
        if not positions:
            positions = [
                PortfolioPosition(bond=bond, quantity=5)
                for bond in list(self._bond_repository.list_bonds())[:3]
            ]
        return Portfolio(positions=positions)
