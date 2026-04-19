from __future__ import annotations

from datetime import date
from typing import Optional

from fastapi import APIRouter

from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.market_data.domain.models import Bond
from bond_portfolio_service.portfolio.domain.calculations import (
    approximate_yield_to_maturity,
    approximate_yield_to_offer,
    conservative_yield,
    coupon_yield,
    modified_duration_years,
)
from bond_portfolio_service.shared.infrastructure.settings import AppSettings


def create_market_data_router(
    settings: AppSettings,
    bond_repository: BondRepository,
) -> APIRouter:
    router = APIRouter(tags=["market-data"])

    @router.get("/market-data/source")
    def market_data_source() -> dict[str, object]:
        return {
            "source": settings.market_data_source,
            "cache_ttl_seconds": settings.market_data_cache_ttl_seconds,
            "moex_boards": settings.moex_boards,
        }

    @router.get("/bonds")
    def list_bonds(as_of: Optional[date] = None) -> list[dict[str, object]]:
        valuation_date = as_of or date.today()
        return [_bond_to_dict(bond, valuation_date) for bond in bond_repository.list_bonds()]

    return router


def _bond_to_dict(bond: Bond, as_of: date) -> dict[str, object]:
    return {
        "isin": bond.isin,
        "ticker": bond.ticker,
        "name": bond.name,
        "issuer": bond.issuer,
        "price_percent": bond.price_percent,
        "clean_price": bond.clean_price,
        "accrued_coupon_income": bond.accrued_coupon_income,
        "dirty_price": bond.dirty_price,
        "coupon_value": bond.coupon_value,
        "annual_coupon": bond.annual_coupon,
        "coupon_annual_percent": bond.annual_coupon / bond.face_value * 100,
        "coupon_frequency_per_year": bond.coupon_frequency_per_year,
        "maturity_date": bond.maturity_date,
        "nearest_offer_date": bond.nearest_offer_date,
        "rating": bond.rating.value,
        "coupon_type": bond.coupon_type.value,
        "liquidity_score": bond.liquidity_score,
        "duration_years": modified_duration_years(bond, as_of),
        "coupon_yield": coupon_yield(bond),
        "yield_to_maturity": approximate_yield_to_maturity(bond, as_of),
        "yield_to_offer": approximate_yield_to_offer(bond, as_of),
        "conservative_yield": conservative_yield(bond, as_of),
    }
