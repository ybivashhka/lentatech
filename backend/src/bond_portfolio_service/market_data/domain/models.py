from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from enum import Enum

from bond_portfolio_service.shared.domain.errors import ValidationError


class CouponType(str, Enum):
    FIXED = "fixed"
    FLOATING = "floating"
    ZERO = "zero"


class Rating(str, Enum):
    AAA = "AAA"
    AA = "AA"
    A = "A"
    BBB = "BBB"
    BB = "BB"
    B = "B"
    CCC = "CCC"
    NR = "NR"

    @property
    def rank(self) -> int:
        order = {
            Rating.AAA: 7,
            Rating.AA: 6,
            Rating.A: 5,
            Rating.BBB: 4,
            Rating.BB: 3,
            Rating.B: 2,
            Rating.CCC: 1,
            Rating.NR: 0,
        }
        return order[self]


@dataclass(frozen=True)
class Bond:
    isin: str
    ticker: str
    name: str
    issuer: str
    price_percent: float
    face_value: float
    accrued_coupon_income: float
    coupon_value: float
    coupon_frequency_per_year: int
    maturity_date: date
    nearest_offer_date: date | None
    rating: Rating
    liquidity_score: float
    coupon_type: CouponType

    def __post_init__(self) -> None:
        if not self.isin:
            raise ValidationError("Bond ISIN is required.")
        if self.price_percent <= 0:
            raise ValidationError("Bond price percent must be positive.")
        if self.face_value <= 0:
            raise ValidationError("Bond face value must be positive.")
        if self.accrued_coupon_income < 0:
            raise ValidationError("Accrued coupon income cannot be negative.")
        if self.coupon_value < 0:
            raise ValidationError("Coupon value cannot be negative.")
        if self.coupon_frequency_per_year <= 0 and self.coupon_type != CouponType.ZERO:
            raise ValidationError("Coupon frequency must be positive for coupon bonds.")
        if not 0 <= self.liquidity_score <= 1:
            raise ValidationError("Liquidity score must be in [0, 1].")

    @property
    def clean_price(self) -> float:
        return self.face_value * self.price_percent / 100

    @property
    def dirty_price(self) -> float:
        return self.clean_price + self.accrued_coupon_income

    @property
    def annual_coupon(self) -> float:
        return self.coupon_value * self.coupon_frequency_per_year

    def years_to_maturity(self, as_of: date) -> float:
        days = max((self.maturity_date - as_of).days, 0)
        return days / 365.25

    def years_to_offer(self, as_of: date) -> float | None:
        if self.nearest_offer_date is None:
            return None
        days = (self.nearest_offer_date - as_of).days
        if days <= 0:
            return None
        return days / 365.25
