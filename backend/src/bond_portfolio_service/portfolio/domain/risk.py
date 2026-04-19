from datetime import date

from bond_portfolio_service.market_data.domain.models import Rating
from bond_portfolio_service.portfolio.domain.calculations import modified_duration_years
from bond_portfolio_service.portfolio.domain.models import Portfolio, RiskFlag


def detect_risk_flags(portfolio: Portfolio, as_of: date, max_issuer_share: float) -> list[RiskFlag]:
    flags: list[RiskFlag] = []

    for issuer, share in portfolio.issuer_shares().items():
        if share > max_issuer_share:
            flags.append(
                RiskFlag(
                    code="high_concentration",
                    message=f"Доля эмитента {issuer} выше лимита: {share:.1%}.",
                    severity="high",
                )
            )

    for position in portfolio.positions:
        bond = position.bond
        if bond.rating.rank <= Rating.BBB.rank:
            flags.append(
                RiskFlag(
                    code="low_rating",
                    message=f"{bond.ticker}: рейтинг {bond.rating.value} требует внимания.",
                    severity="medium",
                )
            )
        if bond.liquidity_score < 0.5:
            flags.append(
                RiskFlag(
                    code="low_liquidity",
                    message=(
                        f"{bond.ticker}: низкая ликвидность, "
                        "выход из позиции может быть дорогим."
                    ),
                    severity="medium",
                )
            )
        years_to_offer = bond.years_to_offer(as_of)
        if years_to_offer is not None and years_to_offer <= 0.75:
            flags.append(
                RiskFlag(
                    code="near_offer",
                    message=f"{bond.ticker}: близкая оферта может изменить ожидаемую доходность.",
                    severity="medium",
                )
            )
        if modified_duration_years(bond, as_of) > 5:
            flags.append(
                RiskFlag(
                    code="rate_sensitivity",
                    message=f"{bond.ticker}: высокая чувствительность к изменению ставки.",
                    severity="medium",
                )
            )

    return flags
