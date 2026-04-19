from __future__ import annotations

from dataclasses import dataclass

from bond_portfolio_service.market_data.domain.models import CouponType, Rating
from bond_portfolio_service.shared.domain.errors import ValidationError


@dataclass(frozen=True)
class ScreeningCriteria:
    investment_amount: float
    investment_horizon_years: float
    target_yield: float
    min_rating: Rating
    desired_coupon_frequency_per_year: int | None
    max_issuer_share: float
    coupon_type: CouponType | None
    tax_rate: float = 0.13
    commission_rate: float = 0.0005

    def __post_init__(self) -> None:
        if self.investment_amount <= 0:
            raise ValidationError("Investment amount must be positive.")
        if self.investment_horizon_years <= 0:
            raise ValidationError("Investment horizon must be positive.")
        if self.target_yield < 0:
            raise ValidationError("Target yield cannot be negative.")
        if not 0 < self.max_issuer_share <= 1:
            raise ValidationError("Max issuer share must be in (0, 1].")
        if not 0 <= self.tax_rate <= 1:
            raise ValidationError("Tax rate must be in [0, 1].")
        if not 0 <= self.commission_rate <= 0.1:
            raise ValidationError("Commission rate must be in [0, 0.1].")
