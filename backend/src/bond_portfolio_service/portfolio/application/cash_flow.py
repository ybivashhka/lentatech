from __future__ import annotations

from datetime import date

from bond_portfolio_service.portfolio.domain.calculations import DEFAULT_TAX_RATE
from bond_portfolio_service.portfolio.domain.models import CashFlowItem, Portfolio


def build_coupon_cash_flow(
    portfolio: Portfolio,
    as_of: date,
    tax_rate: float = 0.0,
    include_principal: bool = False,
) -> list[CashFlowItem]:
    items: list[CashFlowItem] = []
    for position in portfolio.positions:
        bond = position.bond
        if bond.coupon_value > 0:
            interval_days = int(365 / bond.coupon_frequency_per_year)
            payment_date = as_of
            while payment_date < bond.maturity_date:
                payment_date = date.fromordinal(payment_date.toordinal() + interval_days)
                if payment_date > bond.maturity_date:
                    break
                gross_amount = bond.coupon_value * position.quantity
                tax_amount = gross_amount * tax_rate
                items.append(
                    CashFlowItem(
                        date=payment_date,
                        isin=bond.isin,
                        amount=gross_amount - tax_amount,
                        event_type="coupon",
                        gross_amount=gross_amount,
                        tax_amount=tax_amount,
                    )
                )
        if include_principal and bond.maturity_date > as_of:
            gross_amount = bond.face_value * position.quantity
            items.append(
                CashFlowItem(
                    date=bond.maturity_date,
                    isin=bond.isin,
                    amount=gross_amount,
                    event_type="maturity",
                    gross_amount=gross_amount,
                    tax_amount=0.0,
                )
            )
    return sorted(items, key=lambda item: item.date)


def build_net_cash_flow(
    portfolio: Portfolio,
    as_of: date,
    tax_rate: float = DEFAULT_TAX_RATE,
) -> list[CashFlowItem]:
    return build_coupon_cash_flow(
        portfolio,
        as_of,
        tax_rate=tax_rate,
        include_principal=True,
    )


def monthly_cash_flow(items: list[CashFlowItem]) -> dict[str, float]:
    grouped: dict[str, float] = {}
    for item in items:
        key = item.date.strftime("%Y-%m")
        grouped[key] = grouped.get(key, 0.0) + item.amount
    return dict(sorted(grouped.items()))


def monthly_cash_flow_series(
    items: list[CashFlowItem],
    start: date,
    horizon_months: int = 12,
) -> dict[str, float]:
    grouped = monthly_cash_flow(items)
    return {
        month_key: grouped.get(month_key, 0.0)
        for month_key in _month_keys(start, horizon_months)
    }


def low_cash_flow_months(
    monthly_flow: dict[str, float],
    horizon_months: int = 12,
    low_threshold_ratio: float = 0.35,
) -> list[str]:
    if not monthly_flow:
        return []
    months = list(monthly_flow.items())[:horizon_months]
    average = sum(amount for _, amount in months) / len(months)
    threshold = average * low_threshold_ratio
    return [month for month, amount in months if amount <= threshold]


def _month_keys(start: date, horizon_months: int) -> list[str]:
    keys: list[str] = []
    year = start.year
    month = start.month
    for _ in range(horizon_months):
        keys.append(f"{year:04d}-{month:02d}")
        month += 1
        if month > 12:
            month = 1
            year += 1
    return keys
