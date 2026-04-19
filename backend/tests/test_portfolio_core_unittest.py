from __future__ import annotations

import unittest
from datetime import date, timedelta

from bond_portfolio_service.market_data.domain.models import Bond, CouponType, Rating
from bond_portfolio_service.portfolio.application.metrics import weighted_net_conservative_yield
from bond_portfolio_service.portfolio.domain.calculations import conservative_net_yield
from bond_portfolio_service.portfolio.domain.models import Portfolio, PortfolioPosition
from bond_portfolio_service.screening.domain.criteria import ScreeningCriteria
from bond_portfolio_service.shared.domain.errors import ValidationError


class PortfolioCoreTests(unittest.TestCase):
    def setUp(self) -> None:
        today = date.today()
        self.as_of = today
        self.criteria = ScreeningCriteria(
            investment_amount=1_000_000,
            investment_horizon_years=3,
            target_yield=0.0,
            min_rating=Rating.BBB,
            desired_coupon_frequency_per_year=None,
            max_issuer_share=0.6,
            coupon_type=None,
            tax_rate=0.13,
            commission_rate=0.001,
        )
        self.bond_a = Bond(
            isin="TEST0000001",
            ticker="A1",
            name="Bond A",
            issuer="Issuer A",
            price_percent=98,
            face_value=1000,
            accrued_coupon_income=10,
            coupon_value=30,
            coupon_frequency_per_year=2,
            maturity_date=today + timedelta(days=365 * 3),
            nearest_offer_date=None,
            rating=Rating.A,
            liquidity_score=0.8,
            coupon_type=CouponType.FIXED,
        )
        self.bond_b = Bond(
            isin="TEST0000002",
            ticker="B1",
            name="Bond B",
            issuer="Issuer B",
            price_percent=101,
            face_value=1000,
            accrued_coupon_income=5,
            coupon_value=25,
            coupon_frequency_per_year=2,
            maturity_date=today + timedelta(days=365 * 4),
            nearest_offer_date=None,
            rating=Rating.BBB,
            liquidity_score=0.7,
            coupon_type=CouponType.FIXED,
        )

    def test_weighted_net_conservative_yield_matches_manual_formula(self) -> None:
        portfolio = Portfolio(
            positions=(
                PortfolioPosition(self.bond_a, 10),
                PortfolioPosition(self.bond_b, 20),
            )
        )

        helper_value = weighted_net_conservative_yield(portfolio, self.criteria, self.as_of)

        total = portfolio.market_value
        manual = (
            (portfolio.positions[0].market_value / total)
            * conservative_net_yield(
                self.bond_a,
                self.as_of,
                self.criteria.tax_rate,
                self.criteria.commission_rate,
            )
            + (portfolio.positions[1].market_value / total)
            * conservative_net_yield(
                self.bond_b,
                self.as_of,
                self.criteria.tax_rate,
                self.criteria.commission_rate,
            )
        )
        self.assertAlmostEqual(helper_value, manual, places=12)

    def test_fail_fast_invalid_tax_rate(self) -> None:
        with self.assertRaises(ValidationError):
            conservative_net_yield(self.bond_a, self.as_of, tax_rate=1.5, commission_rate=0.001)

    def test_fail_fast_invalid_commission_rate(self) -> None:
        with self.assertRaises(ValidationError):
            conservative_net_yield(self.bond_a, self.as_of, tax_rate=0.13, commission_rate=-0.1)


if __name__ == "__main__":
    unittest.main()
