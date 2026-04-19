from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from bond_portfolio_service.market_data.domain.models import Rating
from bond_portfolio_service.portfolio.domain.calculations import modified_duration_years
from bond_portfolio_service.portfolio.domain.models import Portfolio


@dataclass(frozen=True)
class BondStressImpact:
    isin: str
    ticker: str
    estimated_price_change: float
    reason: str


@dataclass(frozen=True)
class StressTestResult:
    portfolio_value_before: float
    estimated_value_after: float
    estimated_value_change: float
    vulnerable_bonds: list[BondStressImpact]
    weak_spots: list[str]


class StressTester:
    def run(
        self,
        portfolio: Portfolio,
        as_of: date,
        rate_shock_bps: int = 200,
        liquidity_haircut: float = 0.03,
        rating_downgrade_notches: int = 1,
        rating_downgrade_haircut: float = 0.015,
    ) -> StressTestResult:
        shock = rate_shock_bps / 10_000
        impacts: list[BondStressImpact] = []
        after_value = 0.0
        weak_spots: list[str] = []

        for position in portfolio.positions:
            bond = position.bond
            duration = modified_duration_years(bond, as_of)
            rate_price_change = -duration * shock
            liquidity_price_change = -liquidity_haircut if bond.liquidity_score < 0.5 else 0.0
            rating_price_change = (
                -rating_downgrade_haircut
                if _rating_after_downgrade(bond.rating, rating_downgrade_notches).rank
                < Rating.BBB.rank
                else 0.0
            )
            total_change = rate_price_change + liquidity_price_change + rating_price_change
            before = position.market_value
            after_value += before * (1 + total_change)
            if abs(total_change) >= 0.05 or bond.liquidity_score < 0.5 or rating_price_change:
                impacts.append(
                    BondStressImpact(
                        isin=bond.isin,
                        ticker=bond.ticker,
                        estimated_price_change=total_change,
                        reason=(
                            f"duration {duration:.2f}, liquidity score {bond.liquidity_score:.0%}, "
                            f"rating {bond.rating.value}"
                        ),
                    )
                )

        if portfolio.weighted_duration(as_of) > 3.5:
            weak_spots.append("Высокая средняя duration повышает просадку при росте ставок.")
        if any(position.bond.liquidity_score < 0.5 for position in portfolio.positions):
            weak_spots.append("Есть бумаги с низкой ликвидностью.")
        if any(
            _rating_after_downgrade(position.bond.rating, rating_downgrade_notches).rank
            < Rating.BBB.rank
            for position in portfolio.positions
        ):
            weak_spots.append("Снижение рейтинга переводит часть бумаг ниже BBB.")
        if not weak_spots:
            weak_spots.append("Критичных слабых мест в базовом стресс-сценарии не выявлено.")

        before_value = portfolio.market_value
        return StressTestResult(
            portfolio_value_before=before_value,
            estimated_value_after=after_value,
            estimated_value_change=after_value - before_value,
            vulnerable_bonds=sorted(
                impacts, key=lambda item: item.estimated_price_change
            ),
            weak_spots=weak_spots,
        )


def _rating_after_downgrade(rating: Rating, notches: int) -> Rating:
    ratings_by_rank = {
        Rating.AAA.rank: Rating.AAA,
        Rating.AA.rank: Rating.AA,
        Rating.A.rank: Rating.A,
        Rating.BBB.rank: Rating.BBB,
        Rating.BB.rank: Rating.BB,
        Rating.B.rank: Rating.B,
        Rating.CCC.rank: Rating.CCC,
        Rating.NR.rank: Rating.NR,
    }
    new_rank = max(rating.rank - max(notches, 0), Rating.NR.rank)
    return ratings_by_rank.get(new_rank, Rating.NR)
