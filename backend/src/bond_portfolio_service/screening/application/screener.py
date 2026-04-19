from collections.abc import Sequence
from datetime import date

from bond_portfolio_service.market_data.domain.models import Bond
from bond_portfolio_service.portfolio.domain.calculations import conservative_net_yield
from bond_portfolio_service.screening.application.ports import BondFilter
from bond_portfolio_service.screening.domain.criteria import ScreeningCriteria

MIN_TRADEABLE_DIRTY_PRICE = 100.0
MIN_TRADEABLE_FACE_VALUE = 100.0
MIN_LIQUIDITY_SCORE = 0.15
MAX_REASONABLE_NET_CONSERVATIVE_YIELD = 0.60


class BondScreener(BondFilter):
    def filter(self, bonds: Sequence[Bond], criteria: ScreeningCriteria, as_of: date) -> list[Bond]:
        max_maturity_years = criteria.investment_horizon_years * 1.35
        selected: list[Bond] = []
        for bond in bonds:
            if not _passes_market_quality_gate(bond, criteria, as_of):
                continue
            if bond.rating.rank < criteria.min_rating.rank:
                continue
            if criteria.coupon_type is not None and bond.coupon_type != criteria.coupon_type:
                continue
            if (
                criteria.desired_coupon_frequency_per_year is not None
                and bond.coupon_frequency_per_year != criteria.desired_coupon_frequency_per_year
            ):
                continue
            if bond.years_to_maturity(as_of) > max_maturity_years:
                continue
            if (
                conservative_net_yield(
                    bond,
                    as_of,
                    criteria.tax_rate,
                    criteria.commission_rate,
                )
                < criteria.target_yield
            ):
                continue
            selected.append(bond)
        return sorted(
            selected,
            key=lambda item: conservative_net_yield(
                item,
                as_of,
                criteria.tax_rate,
                criteria.commission_rate,
            ),
        )


def _passes_market_quality_gate(
    bond: Bond,
    criteria: ScreeningCriteria,
    as_of: date,
) -> bool:
    if bond.years_to_maturity(as_of) <= 0:
        return False
    if bond.face_value < MIN_TRADEABLE_FACE_VALUE:
        return False
    if bond.dirty_price < MIN_TRADEABLE_DIRTY_PRICE:
        return False
    if bond.price_percent < 10 or bond.price_percent > 150:
        return False
    if bond.liquidity_score < MIN_LIQUIDITY_SCORE:
        return False

    net_conservative_yield = conservative_net_yield(
        bond,
        as_of,
        criteria.tax_rate,
        criteria.commission_rate,
    )
    return net_conservative_yield <= MAX_REASONABLE_NET_CONSERVATIVE_YIELD
