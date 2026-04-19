from __future__ import annotations

import sqlite3
from collections.abc import Sequence
from datetime import date, datetime, timezone
from pathlib import Path
from uuid import uuid4

from bond_portfolio_service.portfolio.application.ports import SavedPortfolioRepository
from bond_portfolio_service.portfolio.domain.saved_portfolio import (
    SavedPortfolio,
    SavedPortfolioPosition,
    SavedPortfolioSummary,
)
from bond_portfolio_service.shared.domain.errors import DomainError


class SqliteSavedPortfolioRepository(SavedPortfolioRepository):
    def __init__(self, database_path: str) -> None:
        self._database_path = database_path
        if database_path != ":memory:":
            Path(database_path).parent.mkdir(parents=True, exist_ok=True)
        self._connection = sqlite3.connect(database_path, check_same_thread=False)
        self._connection.row_factory = sqlite3.Row
        self._init_schema()

    def save(
        self,
        user_id: str,
        name: str,
        positions: Sequence[SavedPortfolioPosition],
        as_of: object,
        max_issuer_share: float,
        tax_rate: float,
        commission_rate: float,
        portfolio_id: str | None = None,
    ) -> SavedPortfolio:
        if not positions:
            raise DomainError("Cannot save an empty portfolio.")
        portfolio_id = portfolio_id or str(uuid4())
        now = datetime.now(timezone.utc)
        as_of_date = _coerce_date(as_of)
        with self._connection:
            existing = self._connection.execute(
                "select created_at from saved_portfolios where portfolio_id = ? and user_id = ?",
                (portfolio_id, user_id),
            ).fetchone()
            created_at = _coerce_datetime(existing["created_at"]) if existing else now
            self._connection.execute(
                """
                insert into saved_portfolios (
                    portfolio_id, user_id, name, as_of, max_issuer_share,
                    tax_rate, commission_rate, created_at, updated_at
                )
                values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                on conflict(portfolio_id) do update set
                    user_id = excluded.user_id,
                    name = excluded.name,
                    as_of = excluded.as_of,
                    max_issuer_share = excluded.max_issuer_share,
                    tax_rate = excluded.tax_rate,
                    commission_rate = excluded.commission_rate,
                    updated_at = excluded.updated_at
                """,
                (
                    portfolio_id,
                    user_id,
                    name,
                    as_of_date.isoformat(),
                    max_issuer_share,
                    tax_rate,
                    commission_rate,
                    created_at.isoformat(),
                    now.isoformat(),
                ),
            )
            self._connection.execute(
                "delete from saved_portfolio_positions where portfolio_id = ?",
                (portfolio_id,),
            )
            self._connection.executemany(
                """
                insert into saved_portfolio_positions (portfolio_id, isin, quantity)
                values (?, ?, ?)
                """,
                [(portfolio_id, position.isin, position.quantity) for position in positions],
            )
        return self.get(portfolio_id, user_id)

    def get(self, portfolio_id: str, user_id: str) -> SavedPortfolio:
        portfolio_row = self._connection.execute(
            """
            select portfolio_id, user_id, name, as_of, max_issuer_share,
                   tax_rate, commission_rate, created_at, updated_at
            from saved_portfolios
            where portfolio_id = ? and user_id = ?
            """,
            (portfolio_id, user_id),
        ).fetchone()
        if portfolio_row is None:
            raise DomainError("Saved portfolio not found.")
        position_rows = self._connection.execute(
            """
            select isin, quantity
            from saved_portfolio_positions
            where portfolio_id = ?
            order by rowid
            """,
            (portfolio_id,),
        ).fetchall()
        return SavedPortfolio(
            portfolio_id=portfolio_row["portfolio_id"],
            user_id=portfolio_row["user_id"],
            name=portfolio_row["name"],
            positions=tuple(
                SavedPortfolioPosition(isin=row["isin"], quantity=row["quantity"])
                for row in position_rows
            ),
            as_of=date.fromisoformat(portfolio_row["as_of"]),
            max_issuer_share=float(portfolio_row["max_issuer_share"]),
            tax_rate=float(portfolio_row["tax_rate"]),
            commission_rate=float(portfolio_row["commission_rate"]),
            created_at=_coerce_datetime(portfolio_row["created_at"]),
            updated_at=_coerce_datetime(portfolio_row["updated_at"]),
        )

    def list_for_user(self, user_id: str) -> Sequence[SavedPortfolioSummary]:
        rows = self._connection.execute(
            """
            select p.portfolio_id, p.user_id, p.name, p.as_of, p.updated_at,
                   count(pos.isin) as positions_count
            from saved_portfolios p
            left join saved_portfolio_positions pos on pos.portfolio_id = p.portfolio_id
            where p.user_id = ?
            group by p.portfolio_id, p.user_id, p.name, p.as_of, p.updated_at
            order by p.updated_at desc
            """,
            (user_id,),
        ).fetchall()
        return [
            SavedPortfolioSummary(
                portfolio_id=row["portfolio_id"],
                user_id=row["user_id"],
                name=row["name"],
                positions_count=row["positions_count"],
                as_of=date.fromisoformat(row["as_of"]),
                updated_at=_coerce_datetime(row["updated_at"]),
            )
            for row in rows
        ]

    def _init_schema(self) -> None:
        with self._connection:
            self._connection.execute(
                """
                create table if not exists saved_portfolios (
                    portfolio_id text primary key,
                    user_id text not null,
                    name text not null,
                    as_of text not null,
                    max_issuer_share real not null,
                    tax_rate real not null,
                    commission_rate real not null,
                    created_at text not null,
                    updated_at text not null
                )
                """
            )
            self._connection.execute(
                """
                create table if not exists saved_portfolio_positions (
                    portfolio_id text not null,
                    isin text not null,
                    quantity integer not null,
                    foreign key(portfolio_id) references saved_portfolios(portfolio_id)
                )
                """
            )


def _coerce_date(value: object) -> date:
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        return date.fromisoformat(value)
    raise DomainError("Invalid saved portfolio date.")


def _coerce_datetime(value: object) -> datetime:
    if isinstance(value, datetime):
        return value
    if isinstance(value, str):
        return datetime.fromisoformat(value)
    raise DomainError("Invalid saved portfolio timestamp.")
