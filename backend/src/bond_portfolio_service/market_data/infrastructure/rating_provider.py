from __future__ import annotations

from bond_portfolio_service.market_data.application.ports import RatingProvider
from bond_portfolio_service.market_data.domain.models import Rating


_RUSSIAN_RATINGS: dict[str, Rating] = {
    "RU000A0JX4K": Rating.AAA,
    "RU000A0JX7W": Rating.AAA,
    "RU000A0JWKK": Rating.AA,
    "RU000A0JWL2": Rating.AA,
    "RU000A0JWL3": Rating.AA,
    "RU000A0JWM1": Rating.A,
    "RU000A0JWM2": Rating.A,
    "RU000A0JWN0": Rating.BBB,
    "RU000A0JWN1": Rating.BBB,
    "RU000A106FA4": Rating.AAA,
    "RU000A105EX7": Rating.AAA,
    "RU000A104ZK2": Rating.AA,
    "RU000A107ABC": Rating.AA,
    "RU000A106XYZ": Rating.BBB,
    "Минфин РФ": Rating.AAA,
    "Сбербанк": Rating.AAA,
    "Газпром": Rating.AA,
    "Альфа-Банк": Rating.AA,
    "Ритейл Финанс": Rating.BBB,
    "ВТБ": Rating.AA,
    "Роснефть": Rating.AA,
    "МТС": Rating.A,
    "Лукойл": Rating.AA,
    "Северсталь": Rating.A,
    "Магнит": Rating.A,
    "ФСК ЕЭС": Rating.BBB,
    "РЖД": Rating.AA,
    "Россельхозбанк": Rating.A,
    "ГПБ": Rating.AA,
    "ТКС Холдинг": Rating.BB,
    "ОКБ": Rating.BB,
    "Совкомбанк": Rating.BB,
}


class ConfigurableRatingProvider(RatingProvider):
    """Rating provider backed by a static mapping.

    In production, this should be replaced with an adapter to ACRA/Expert RA/NRA APIs.
    """

    def __init__(self, ratings: dict[str, Rating] | None = None) -> None:
        self._ratings = ratings or _RUSSIAN_RATINGS

    def rating_for(self, issuer: str, isin: str) -> Rating:
        return self._ratings.get(isin) or self._ratings.get(issuer) or Rating.NR

    def update_ratings(self, updates: dict[str, Rating]) -> None:
        self._ratings.update(updates)
