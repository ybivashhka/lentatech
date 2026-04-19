from __future__ import annotations

from collections.abc import Sequence
from datetime import date
from typing import Any

import httpx

from bond_portfolio_service.market_data.application.ports import BondRepository, RatingProvider
from bond_portfolio_service.market_data.domain.models import Bond, CouponType, Rating


class StaticRatingProvider(RatingProvider):
    """Demo rating source until an external rating adapter is connected."""

    def __init__(self, ratings_by_issuer: dict[str, Rating] | None = None) -> None:
        self._ratings_by_issuer = ratings_by_issuer or {}

    def rating_for(self, issuer: str, isin: str) -> Rating:
        return self._ratings_by_issuer.get(issuer) or self._ratings_by_issuer.get(isin) or Rating.NR


class MoexIssBondRepository(BondRepository):
    """MOEX ISS adapter for bond boards.

    MOEX does not provide credit ratings in the bond board payload, so ratings stay behind
    a separate RatingProvider port.
    """

    _SECURITY_COLUMNS = ",".join(
        [
            "SECID",
            "SHORTNAME",
            "SECNAME",
            "ISIN",
            "PREVPRICE",
            "PREVWAPRICE",
            "ACCRUEDINT",
            "FACEVALUE",
            "COUPONVALUE",
            "COUPONPERIOD",
            "MATDATE",
            "BUYBACKDATE",
        ]
    )
    _MARKETDATA_COLUMNS = "SECID,VALTODAY,NUMTRADES"

    def __init__(
        self,
        base_url: str = "https://iss.moex.com/iss",
        boards: Sequence[str] = ("TQCB", "TQOB"),
        rating_provider: RatingProvider | None = None,
        client: httpx.Client | None = None,
        timeout_seconds: float = 10,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._boards = tuple(boards)
        self._rating_provider = rating_provider or StaticRatingProvider()
        self._client = client or httpx.Client()
        self._timeout_seconds = timeout_seconds

    def list_bonds(self) -> Sequence[Bond]:
        bonds_by_isin: dict[str, Bond] = {}
        for board in self._boards:
            payload = self._request_board(board)
            marketdata_by_ticker = {
                row["SECID"]: row for row in _table_rows(payload.get("marketdata", {}))
            }
            for row in _table_rows(payload.get("securities", {})):
                bond = self._bond_from_row(row, marketdata_by_ticker.get(row.get("SECID")))
                if bond is None:
                    continue
                bonds_by_isin[bond.isin] = bond
        return sorted(
            bonds_by_isin.values(),
            key=lambda bond: (bond.liquidity_score, bond.rating.rank),
            reverse=True,
        )

    def _request_board(self, board: str) -> dict[str, Any]:
        url = f"{self._base_url}/engines/stock/markets/bonds/boards/{board}/securities.json"
        response = self._client.get(
            url,
            params={
                "iss.meta": "off",
                "iss.only": "securities,marketdata",
                "securities.columns": self._SECURITY_COLUMNS,
                "marketdata.columns": self._MARKETDATA_COLUMNS,
            },
            timeout=self._timeout_seconds,
        )
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, dict):
            raise ValueError("Unexpected MOEX ISS response shape.")
        return payload

    def _bond_from_row(
        self,
        row: dict[str, Any],
        marketdata: dict[str, Any] | None,
    ) -> Bond | None:
        ticker = _text(row.get("SECID"))
        isin = _text(row.get("ISIN")) or ticker
        name = _text(row.get("SECNAME")) or _text(row.get("SHORTNAME")) or ticker
        issuer = name
        price_percent = _number(row.get("PREVPRICE")) or _number(row.get("PREVWAPRICE"))
        face_value = _number(row.get("FACEVALUE")) or 1000.0
        maturity_date = _date(row.get("MATDATE"))

        if not ticker or not isin or price_percent is None or maturity_date is None:
            return None

        accrued_coupon_income = _number(row.get("ACCRUEDINT")) or 0.0
        coupon_value = _number(row.get("COUPONVALUE")) or 0.0
        coupon_period = _number(row.get("COUPONPERIOD"))
        coupon_frequency = _coupon_frequency(coupon_value, coupon_period)
        coupon_type = CouponType.ZERO if coupon_value == 0 else CouponType.FIXED
        rating = self._rating_provider.rating_for(issuer, isin)

        return Bond(
            isin=isin,
            ticker=ticker,
            name=name,
            issuer=issuer,
            price_percent=price_percent,
            face_value=face_value,
            accrued_coupon_income=accrued_coupon_income,
            coupon_value=coupon_value,
            coupon_frequency_per_year=coupon_frequency,
            maturity_date=maturity_date,
            nearest_offer_date=_date(row.get("BUYBACKDATE")),
            rating=rating,
            liquidity_score=_liquidity_score(marketdata),
            coupon_type=coupon_type,
        )


def _table_rows(table: Any) -> list[dict[str, Any]]:
    if not isinstance(table, dict):
        return []
    columns = table.get("columns")
    data = table.get("data")
    if not isinstance(columns, list) or not isinstance(data, list):
        return []
    return [dict(zip(columns, item)) for item in data if isinstance(item, list)]


def _text(value: Any) -> str:
    return str(value).strip() if value is not None else ""


def _number(value: Any) -> float | None:
    if value in (None, ""):
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _date(value: Any) -> date | None:
    text = _text(value)
    if not text:
        return None
    try:
        return date.fromisoformat(text)
    except ValueError:
        return None


def _coupon_frequency(coupon_value: float, coupon_period: float | None) -> int:
    if coupon_value == 0:
        return 0
    if coupon_period is None or coupon_period <= 0:
        return 2
    return max(round(365 / coupon_period), 1)


def _liquidity_score(marketdata: dict[str, Any] | None) -> float:
    if marketdata is None:
        return 0.2
    value_today = _number(marketdata.get("VALTODAY")) or 0.0
    trades = _number(marketdata.get("NUMTRADES")) or 0.0
    value_component = min(value_today / 50_000_000, 1)
    trades_component = min(trades / 100, 1)
    return min(0.1 + value_component * 0.45 + trades_component * 0.45, 1)
