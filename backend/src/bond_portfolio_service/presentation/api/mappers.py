from __future__ import annotations

from collections.abc import Sequence

from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.portfolio.domain.models import Portfolio, PortfolioPosition
from bond_portfolio_service.presentation.api.schemas import PositionIn, ScreeningCriteriaIn
from bond_portfolio_service.screening.domain.criteria import ScreeningCriteria
from bond_portfolio_service.shared.domain.errors import DomainError


def criteria_from_payload(payload: ScreeningCriteriaIn) -> ScreeningCriteria:
    return ScreeningCriteria(
        investment_amount=payload.investment_amount,
        investment_horizon_years=payload.investment_horizon_years,
        target_yield=payload.target_yield,
        min_rating=payload.min_rating,
        desired_coupon_frequency_per_year=payload.desired_coupon_frequency_per_year,
        max_issuer_share=payload.max_issuer_share,
        coupon_type=payload.coupon_type,
        tax_rate=payload.tax_rate,
        commission_rate=payload.commission_rate,
    )


def portfolio_from_positions(
    positions: Sequence[PositionIn],
    bond_repository: BondRepository,
) -> Portfolio:
    bonds_by_isin = {bond.isin: bond for bond in bond_repository.list_bonds()}
    result_positions: list[PortfolioPosition] = []
    for position in positions:
        if position.isin not in bonds_by_isin:
            raise DomainError(f"Unknown bond ISIN: {position.isin}.")
        result_positions.append(
            PortfolioPosition(bond=bonds_by_isin[position.isin], quantity=position.quantity)
        )
    return Portfolio(result_positions)
