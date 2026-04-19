from __future__ import annotations

from datetime import date
from typing import Optional

from pydantic import BaseModel, Field

from bond_portfolio_service.market_data.domain.models import CouponType, Rating


class ScreeningCriteriaIn(BaseModel):
    investment_amount: float = Field(gt=0)
    investment_horizon_years: float = Field(gt=0)
    target_yield: float = Field(ge=0, description="Decimal value, e.g. 0.14 for 14%.")
    min_rating: Rating
    desired_coupon_frequency_per_year: Optional[int] = Field(default=None, gt=0)
    max_issuer_share: float = Field(gt=0, le=1)
    coupon_type: Optional[CouponType] = None
    tax_rate: float = Field(default=0.13, ge=0, le=1)
    commission_rate: float = Field(default=0.0005, ge=0, le=0.1)
    as_of: date = Field(default_factory=date.today)


class PositionIn(BaseModel):
    isin: str
    quantity: int = Field(gt=0)


class RebalanceIn(ScreeningCriteriaIn):
    current_positions: list[PositionIn]


class StressTestIn(BaseModel):
    positions: list[PositionIn]
    as_of: date = Field(default_factory=date.today)
    rate_shock_bps: int = 200
    liquidity_haircut: float = Field(default=0.03, ge=0, le=1)
    rating_downgrade_notches: int = Field(default=1, ge=0, le=7)
    rating_downgrade_haircut: float = Field(default=0.015, ge=0, le=1)


class PortfolioAnalysisIn(BaseModel):
    positions: list[PositionIn]
    as_of: date = Field(default_factory=date.today)
    max_issuer_share: float = Field(default=0.35, gt=0, le=1)
    tax_rate: float = Field(default=0.13, ge=0, le=1)
    commission_rate: float = Field(default=0.0005, ge=0, le=0.1)


class SavedPortfolioIn(BaseModel):
    user_id: str = "demo-user"
    name: str = Field(min_length=1, max_length=120)
    positions: list[PositionIn]
    as_of: date = Field(default_factory=date.today)
    max_issuer_share: float = Field(default=0.35, gt=0, le=1)
    tax_rate: float = Field(default=0.13, ge=0, le=1)
    commission_rate: float = Field(default=0.0005, ge=0, le=0.1)
    portfolio_id: Optional[str] = None


class UserGoalIn(BaseModel):
    investment_amount: float = Field(gt=0)
    investment_horizon_years: float = Field(gt=0)
    target_yield: float = Field(ge=0)
    min_rating: Rating = Rating.BBB
    max_issuer_share: float = Field(default=0.35, gt=0, le=1)
    tax_rate: float = Field(default=0.13, ge=0, le=1)
    commission_rate: float = Field(default=0.0005, ge=0, le=0.1)


class AssistantQuestionIn(BaseModel):
    user_id: str = "demo-user"
    question: str = Field(min_length=1, max_length=500)
