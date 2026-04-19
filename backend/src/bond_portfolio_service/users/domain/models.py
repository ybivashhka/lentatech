from dataclasses import dataclass

from bond_portfolio_service.market_data.domain.models import Rating
from bond_portfolio_service.shared.domain.errors import ValidationError


@dataclass(frozen=True)
class UserGoal:
    user_id: str
    investment_amount: float
    investment_horizon_years: float
    target_yield: float
    min_rating: Rating
    max_issuer_share: float
    tax_rate: float
    commission_rate: float

    def __post_init__(self) -> None:
        if not self.user_id:
            raise ValidationError("User id is required.")
        if self.investment_amount <= 0:
            raise ValidationError("Goal investment amount must be positive.")
        if self.investment_horizon_years <= 0:
            raise ValidationError("Goal horizon must be positive.")
        if self.target_yield < 0:
            raise ValidationError("Goal target yield cannot be negative.")
        if not 0 < self.max_issuer_share <= 1:
            raise ValidationError("Goal issuer share must be in (0, 1].")
        if not 0 <= self.tax_rate <= 1:
            raise ValidationError("Goal tax rate must be in [0, 1].")
        if not 0 <= self.commission_rate <= 0.1:
            raise ValidationError("Goal commission rate must be in [0, 0.1].")
