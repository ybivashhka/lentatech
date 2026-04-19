from collections.abc import Sequence
from datetime import date

from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.market_data.domain.models import Bond, CouponType, Rating


class InMemoryBondRepository(BondRepository):
    """Demo repository used until MOEX ISS adapter and persistence are connected."""

    def __init__(self) -> None:
        self._bonds = (
            Bond(
                isin="RU000A106FA4",
                ticker="OFZ26243",
                name="ОФЗ 26243",
                issuer="Минфин РФ",
                price_percent=91.4,
                face_value=1000,
                accrued_coupon_income=24.1,
                coupon_value=48.64,
                coupon_frequency_per_year=2,
                maturity_date=date(2038, 5, 19),
                nearest_offer_date=None,
                rating=Rating.AAA,
                liquidity_score=0.95,
                coupon_type=CouponType.FIXED,
            ),
            Bond(
                isin="RU000A105EX7",
                ticker="SBERBOND26",
                name="Сбер БО 26",
                issuer="Сбербанк",
                price_percent=98.2,
                face_value=1000,
                accrued_coupon_income=17.6,
                coupon_value=42.0,
                coupon_frequency_per_year=4,
                maturity_date=date(2027, 9, 15),
                nearest_offer_date=None,
                rating=Rating.AAA,
                liquidity_score=0.82,
                coupon_type=CouponType.FIXED,
            ),
            Bond(
                isin="RU000A104ZK2",
                ticker="GAZP28",
                name="Газпром капитал 28",
                issuer="Газпром",
                price_percent=96.5,
                face_value=1000,
                accrued_coupon_income=29.3,
                coupon_value=55.0,
                coupon_frequency_per_year=2,
                maturity_date=date(2028, 4, 10),
                nearest_offer_date=None,
                rating=Rating.AA,
                liquidity_score=0.74,
                coupon_type=CouponType.FIXED,
            ),
            Bond(
                isin="RU000A107ABC",
                ticker="ALFA29",
                name="Альфа-Банк БО 29",
                issuer="Альфа-Банк",
                price_percent=100.8,
                face_value=1000,
                accrued_coupon_income=9.8,
                coupon_value=39.5,
                coupon_frequency_per_year=4,
                maturity_date=date(2029, 3, 2),
                nearest_offer_date=date(2027, 3, 2),
                rating=Rating.AA,
                liquidity_score=0.68,
                coupon_type=CouponType.FLOATING,
            ),
            Bond(
                isin="RU000A106XYZ",
                ticker="RETAIL27",
                name="Ритейл Финанс 27",
                issuer="Ритейл Финанс",
                price_percent=94.7,
                face_value=1000,
                accrued_coupon_income=36.2,
                coupon_value=64.0,
                coupon_frequency_per_year=2,
                maturity_date=date(2027, 11, 20),
                nearest_offer_date=None,
                rating=Rating.BBB,
                liquidity_score=0.41,
                coupon_type=CouponType.FIXED,
            ),
        )

    def list_bonds(self) -> Sequence[Bond]:
        return self._bonds
