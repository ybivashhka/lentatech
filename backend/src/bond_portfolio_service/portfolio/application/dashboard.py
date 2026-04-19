from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from bond_portfolio_service.notifications.application.events import PortfolioEvent
from bond_portfolio_service.portfolio.application.analyze_portfolio import PortfolioAnalysisResult
from bond_portfolio_service.portfolio.domain.saved_portfolio import SavedPortfolio
from bond_portfolio_service.users.domain.models import UserGoal


@dataclass(frozen=True)
class DashboardPortfolioCard:
    portfolio_id: str
    name: str
    market_value: float
    net_yield_to_maturity: float
    duration: float
    risk_flags_count: int
    updated_at: object


@dataclass(frozen=True)
class DashboardSummary:
    user_id: str
    portfolios_count: int
    total_market_value: float
    weighted_net_yield_to_maturity: float
    money_weighted_return: float | None
    weighted_duration: float
    risk_flags_count: int
    high_risk_flags_count: int
    expected_tax_amount: float
    expected_principal_amount: float
    goal: UserGoal | None
    goal_gap: dict[str, float]
    issuer_allocation: dict[str, float]
    rating_allocation: dict[str, float]
    monthly_cash_flow: dict[str, float]
    upcoming_events: list[PortfolioEvent]
    recommendations: list[str]
    portfolios: list[DashboardPortfolioCard]


class DashboardBuilder:
    def build(
        self,
        user_id: str,
        saved_portfolios: list[SavedPortfolio],
        analyses: list[PortfolioAnalysisResult],
        as_of: date,
        goal: UserGoal | None = None,
    ) -> DashboardSummary:
        total_market_value = sum(analysis.market_value for analysis in analyses)
        issuer_values: dict[str, float] = {}
        rating_values: dict[str, float] = {}
        monthly_cash_flow: dict[str, float] = {}
        upcoming_events: list[PortfolioEvent] = []
        risk_flags_count = 0
        high_risk_flags_count = 0
        expected_tax_amount = 0.0
        expected_principal_amount = 0.0

        for analysis in analyses:
            risk_flags_count += len(analysis.risk_flags)
            high_risk_flags_count += sum(
                1 for flag in analysis.risk_flags if flag.severity == "high"
            )
            expected_tax_amount += analysis.expected_tax_amount
            expected_principal_amount += analysis.expected_principal_amount
            upcoming_events.extend(analysis.events)
            for month, amount in analysis.monthly_cash_flow.items():
                monthly_cash_flow[month] = monthly_cash_flow.get(month, 0.0) + amount
            for position in analysis.positions:
                issuer_values[position.issuer] = issuer_values.get(position.issuer, 0.0) + (
                    position.market_value
                )
                rating_values[position.rating] = rating_values.get(position.rating, 0.0) + (
                    position.market_value
                )

        portfolios = [
            DashboardPortfolioCard(
                portfolio_id=saved.portfolio_id,
                name=saved.name,
                market_value=analysis.market_value,
                net_yield_to_maturity=analysis.weighted_net_yield_to_maturity,
                duration=analysis.weighted_duration,
                risk_flags_count=len(analysis.risk_flags),
                updated_at=saved.updated_at,
            )
            for saved, analysis in zip(saved_portfolios, analyses)
        ]

        return DashboardSummary(
            user_id=user_id,
            portfolios_count=len(saved_portfolios),
            total_market_value=total_market_value,
            weighted_net_yield_to_maturity=_weighted_metric(
                analyses,
                "weighted_net_yield_to_maturity",
            ),
            money_weighted_return=_weighted_optional_metric(
                analyses,
                "money_weighted_return",
            ),
            weighted_duration=_weighted_metric(analyses, "weighted_duration"),
            risk_flags_count=risk_flags_count,
            high_risk_flags_count=high_risk_flags_count,
            expected_tax_amount=expected_tax_amount,
            expected_principal_amount=expected_principal_amount,
            goal=goal,
            goal_gap=_goal_gap(goal, total_market_value, analyses),
            issuer_allocation=_allocation(issuer_values, total_market_value),
            rating_allocation=_allocation(rating_values, total_market_value),
            monthly_cash_flow=dict(sorted(monthly_cash_flow.items())),
            upcoming_events=sorted(upcoming_events, key=lambda item: item.date)[:10],
            recommendations=_recommendations(
                as_of,
                total_market_value,
                high_risk_flags_count,
                risk_flags_count,
                analyses,
                goal,
            ),
            portfolios=portfolios,
        )


def _weighted_metric(analyses: list[PortfolioAnalysisResult], metric_name: str) -> float:
    total = sum(analysis.market_value for analysis in analyses)
    if total <= 0:
        return 0.0
    return sum(
        analysis.market_value / total * float(getattr(analysis, metric_name))
        for analysis in analyses
    )


def _weighted_optional_metric(
    analyses: list[PortfolioAnalysisResult],
    metric_name: str,
) -> float | None:
    weighted_values: list[tuple[float, float]] = []
    for analysis in analyses:
        value = getattr(analysis, metric_name)
        if value is not None:
            weighted_values.append((analysis.market_value, float(value)))
    total = sum(weight for weight, _ in weighted_values)
    if total <= 0:
        return None
    return sum(weight / total * value for weight, value in weighted_values)


def _allocation(values: dict[str, float], total: float) -> dict[str, float]:
    if total <= 0:
        return {}
    return dict(
        sorted(
            ((name, value / total) for name, value in values.items()),
            key=lambda item: item[1],
            reverse=True,
        )
    )


def _recommendations(
    as_of: date,
    total_market_value: float,
    high_risk_flags_count: int,
    risk_flags_count: int,
    analyses: list[PortfolioAnalysisResult],
    goal: UserGoal | None,
) -> list[str]:
    recommendations: list[str] = []
    if total_market_value <= 0:
        return ["Сохраните первый портфель, чтобы кабинет начал отслеживать риск и выплаты."]
    if high_risk_flags_count:
        recommendations.append(
            "Сначала разберите high risk flags: они сильнее всего влияют на профиль риска."
        )
    if risk_flags_count and not high_risk_flags_count:
        recommendations.append(
            "Проверьте medium risk flags: часть риска можно снизить без резкой потери доходности."
        )
    if any(as_of.strftime("%Y-%m") in analysis.low_cash_flow_months for analysis in analyses):
        recommendations.append(
            "В ближайшем месяце слабый cash flow: рассмотрите бумаги с иным графиком купонов."
        )
    if any(analysis.weighted_duration > 3.5 for analysis in analyses):
        recommendations.append(
            "Duration выше комфортного уровня: стресс-тест ставки особенно важен."
        )
    if goal is not None:
        current_yield = _weighted_metric(analyses, "weighted_net_yield_to_maturity")
        if current_yield < goal.target_yield:
            recommendations.append(
                "Net YTM ниже цели: повышайте доходность только после проверки "
                "рейтинга и ликвидности."
            )
        if total_market_value < goal.investment_amount:
            recommendations.append("Портфель ниже целевой суммы: можно планировать докупку.")
    if not recommendations:
        recommendations.append(
            "Критичных отклонений не видно: портфель можно сопровождать через события и cash flow."
        )
    return recommendations


def _goal_gap(
    goal: UserGoal | None,
    total_market_value: float,
    analyses: list[PortfolioAnalysisResult],
) -> dict[str, float]:
    if goal is None:
        return {}
    return {
        "investment_amount_gap": total_market_value - goal.investment_amount,
        "net_yield_gap": _weighted_metric(analyses, "weighted_net_yield_to_maturity")
        - goal.target_yield,
    }
