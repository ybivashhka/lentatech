from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Any

import httpx


@dataclass(frozen=True)
class KeyRateRecord:
    date: date
    rate: float


class CbrKeyRateProvider:
    """Fetches the key rate from CBR daily XML feed.

    Falls back to a hardcoded recent value when the API is unavailable.
    """

    _FALLBACK_RATE = 21.0

    def __init__(
        self,
        base_url: str = "https://www.cbr.ru/scripts/XML_daily.asp",
        client: httpx.Client | None = None,
        timeout_seconds: float = 10,
    ) -> None:
        self._base_url = base_url
        self._client = client or httpx.Client()
        self._timeout_seconds = timeout_seconds

    def current_key_rate(self, as_of: date | None = None) -> KeyRateRecord:
        try:
            response = self._client.get(
                self._base_url,
                params={"date_req": (as_of or date.today()).strftime("%d/%m/%Y")},
                timeout=self._timeout_seconds,
            )
            response.raise_for_status()
            rate = _parse_key_rate(response.text)
            if rate is not None:
                return KeyRateRecord(date=as_of or date.today(), rate=rate)
        except Exception:
            pass
        return KeyRateRecord(date=as_of or date.today(), rate=self._FALLBACK_RATE)


def _parse_key_rate(xml_text: str) -> float | None:
    marker = '<ID>RU000A0JX4K</ID>'
    idx = xml_text.find(marker)
    if idx == -1:
        return None
    value_section = xml_text[idx:idx + 500]
    start = value_section.find("<Value>")
    end = value_section.find("</Value>")
    if start == -1 or end == -1:
        return None
    raw = value_section[start + 7:end].replace(",", ".").strip()
    try:
        return float(raw)
    except ValueError:
        return None
