from __future__ import annotations

from collections.abc import Sequence
from datetime import date
from math import isfinite

from bond_portfolio_service.market_data.domain.models import Bond
from bond_portfolio_service.shared.domain.errors import ValidationError

DEFAULT_TAX_RATE = 0.13
DEFAULT_COMMISSION_RATE = 0.0005


def coupon_yield(bond: Bond) -> float:
    if bond.dirty_price <= 0:
        return 0.0
    return bond.annual_coupon / bond.dirty_price


def purchase_cost(bond: Bond, commission_rate: float = DEFAULT_COMMISSION_RATE) -> float:
    _validate_commission_rate(commission_rate)
    return bond.dirty_price * (1 + commission_rate)


def net_coupon_yield(
    bond: Bond,
    tax_rate: float = DEFAULT_TAX_RATE,
    commission_rate: float = DEFAULT_COMMISSION_RATE,
) -> float:
    _validate_tax_rate(tax_rate)
    cost = purchase_cost(bond, commission_rate)
    if cost <= 0:
        return 0.0
    return bond.annual_coupon * (1 - tax_rate) / cost


def approximate_yield_to_maturity(bond: Bond, as_of: date) -> float:
    years = bond.years_to_maturity(as_of)
    if years <= 0 or bond.dirty_price <= 0:
        return 0.0
    annualized_discount_gain = (bond.face_value - bond.dirty_price) / years
    average_capital = (bond.face_value + bond.dirty_price) / 2
    return (bond.annual_coupon + annualized_discount_gain) / average_capital


def approximate_net_yield_to_maturity(
    bond: Bond,
    as_of: date,
    tax_rate: float = DEFAULT_TAX_RATE,
    commission_rate: float = DEFAULT_COMMISSION_RATE,
) -> float:
    _validate_tax_rate(tax_rate)
    years = bond.years_to_maturity(as_of)
    cost = purchase_cost(bond, commission_rate)
    if years <= 0 or cost <= 0:
        return 0.0
    price_gain = bond.face_value - cost
    after_tax_price_gain = price_gain - max(price_gain, 0) * tax_rate
    annualized_price_gain = after_tax_price_gain / years
    annual_coupon_after_tax = bond.annual_coupon * (1 - tax_rate)
    average_capital = (bond.face_value + cost) / 2
    return (annual_coupon_after_tax + annualized_price_gain) / average_capital


def approximate_yield_to_offer(bond: Bond, as_of: date) -> float | None:
    years = bond.years_to_offer(as_of)
    if years is None or bond.dirty_price <= 0:
        return None
    annualized_discount_gain = (bond.face_value - bond.dirty_price) / years
    average_capital = (bond.face_value + bond.dirty_price) / 2
    return (bond.annual_coupon + annualized_discount_gain) / average_capital


def approximate_net_yield_to_offer(
    bond: Bond,
    as_of: date,
    tax_rate: float = DEFAULT_TAX_RATE,
    commission_rate: float = DEFAULT_COMMISSION_RATE,
) -> float | None:
    _validate_tax_rate(tax_rate)
    years = bond.years_to_offer(as_of)
    cost = purchase_cost(bond, commission_rate)
    if years is None or cost <= 0:
        return None
    price_gain = bond.face_value - cost
    after_tax_price_gain = price_gain - max(price_gain, 0) * tax_rate
    annualized_price_gain = after_tax_price_gain / years
    annual_coupon_after_tax = bond.annual_coupon * (1 - tax_rate)
    average_capital = (bond.face_value + cost) / 2
    return (annual_coupon_after_tax + annualized_price_gain) / average_capital


def conservative_yield(bond: Bond, as_of: date) -> float:
    yields = [coupon_yield(bond), approximate_yield_to_maturity(bond, as_of)]
    offer_yield = approximate_yield_to_offer(bond, as_of)
    if offer_yield is not None:
        yields.append(offer_yield)
    return min(yields)


def conservative_net_yield(
    bond: Bond,
    as_of: date,
    tax_rate: float = DEFAULT_TAX_RATE,
    commission_rate: float = DEFAULT_COMMISSION_RATE,
) -> float:
    _validate_tax_rate(tax_rate)
    yields = [
        net_coupon_yield(bond, tax_rate, commission_rate),
        approximate_net_yield_to_maturity(bond, as_of, tax_rate, commission_rate),
    ]
    offer_yield = approximate_net_yield_to_offer(bond, as_of, tax_rate, commission_rate)
    if offer_yield is not None:
        yields.append(offer_yield)
    return min(yields)


def yield_breakdown(
    bond: Bond,
    as_of: date,
    tax_rate: float = DEFAULT_TAX_RATE,
    commission_rate: float = DEFAULT_COMMISSION_RATE,
) -> dict[str, float | None]:
    _validate_tax_rate(tax_rate)
    _validate_commission_rate(commission_rate)
    commission_amount = bond.dirty_price * commission_rate
    return {
        "clean_price": bond.clean_price,
        "accrued_coupon_income": bond.accrued_coupon_income,
        "dirty_price": bond.dirty_price,
        "commission_amount": commission_amount,
        "purchase_cost": bond.dirty_price + commission_amount,
        "annual_coupon_gross": bond.annual_coupon,
        "annual_coupon_net": bond.annual_coupon * (1 - tax_rate),
        "coupon_yield_gross": coupon_yield(bond),
        "coupon_yield_net": net_coupon_yield(bond, tax_rate, commission_rate),
        "yield_to_maturity_gross": approximate_yield_to_maturity(bond, as_of),
        "yield_to_maturity_net": approximate_net_yield_to_maturity(
            bond,
            as_of,
            tax_rate,
            commission_rate,
        ),
        "yield_to_offer_gross": approximate_yield_to_offer(bond, as_of),
        "yield_to_offer_net": approximate_net_yield_to_offer(
            bond,
            as_of,
            tax_rate,
            commission_rate,
        ),
        "conservative_yield_gross": conservative_yield(bond, as_of),
        "conservative_yield_net": conservative_net_yield(
            bond,
            as_of,
            tax_rate,
            commission_rate,
        ),
    }


def xirr(cash_flows: Sequence[tuple[date, float]]) -> float | None:
    if len(cash_flows) < 2:
        return None
    if not any(amount < 0 for _, amount in cash_flows):
        return None
    if not any(amount > 0 for _, amount in cash_flows):
        return None

    ordered = sorted(cash_flows, key=lambda item: item[0])
    start = ordered[0][0]

    def npv(rate: float) -> float:
        total = 0.0
        for flow_date, amount in ordered:
            years = (flow_date - start).days / 365.25
            total += amount / ((1 + rate) ** years)
        return total

    low = -0.9999
    high = 10.0
    low_value = npv(low)
    high_value = npv(high)
    if low_value * high_value > 0:
        return None

    for _ in range(100):
        mid = (low + high) / 2
        mid_value = npv(mid)
        if abs(mid_value) < 1e-7:
            return mid
        if low_value * mid_value <= 0:
            high = mid
            high_value = mid_value
        else:
            low = mid
            low_value = mid_value

    result = (low + high) / 2
    return result if isfinite(result) else None


def macaulay_duration_years(bond: Bond, as_of: date) -> float:
    years = bond.years_to_maturity(as_of)
    if years <= 0:
        return 0.0
    # MVP approximation: coupon bonds have duration below maturity; discount effect is ignored.
    coupon_adjustment = 0.72 if bond.annual_coupon > 0 else 1.0
    return max(0.1, years * coupon_adjustment)


def modified_duration_years(bond: Bond, as_of: date) -> float:
    ytm = max(approximate_yield_to_maturity(bond, as_of), 0)
    return macaulay_duration_years(bond, as_of) / (1 + ytm)


def _validate_tax_rate(tax_rate: float) -> None:
    if not 0 <= tax_rate <= 1:
        raise ValidationError("Tax rate must be in [0, 1].")


def _validate_commission_rate(commission_rate: float) -> None:
    if not 0 <= commission_rate <= 0.1:
        raise ValidationError("Commission rate must be in [0, 0.1].")
