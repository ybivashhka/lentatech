from __future__ import annotations

from dataclasses import dataclass
from os import getenv
from pathlib import Path


@dataclass(frozen=True)
class AppSettings:
    market_data_source: str
    moex_base_url: str
    moex_boards: tuple[str, ...]
    market_data_cache_ttl_seconds: int
    cbr_base_url: str
    database_path: str
    notification_database_path: str

    @classmethod
    def from_env(cls) -> AppSettings:
        default_database_path = str(
            Path(__file__).resolve().parents[4] / "data" / "bond_portfolio.sqlite3"
        )
        default_notification_db = str(
            Path(__file__).resolve().parents[4] / "data" / "notifications.sqlite3"
        )
        boards = tuple(
            board.strip()
            for board in getenv("BOND_MOEX_BOARDS", "TQCB,TQOB").split(",")
            if board.strip()
        )
        return cls(
            market_data_source=getenv("BOND_MARKET_DATA_SOURCE", "moex").lower(),
            moex_base_url=getenv("BOND_MOEX_BASE_URL", "https://iss.moex.com/iss"),
            moex_boards=boards,
            market_data_cache_ttl_seconds=int(getenv("BOND_MARKET_DATA_CACHE_TTL", "900")),
            cbr_base_url=getenv("BOND_CBR_BASE_URL", "https://www.cbr.ru/scripts/XML_daily.asp"),
            database_path=getenv("BOND_DATABASE_PATH", default_database_path),
            notification_database_path=getenv("BOND_NOTIFICATION_DATABASE_PATH", default_notification_db),
        )
