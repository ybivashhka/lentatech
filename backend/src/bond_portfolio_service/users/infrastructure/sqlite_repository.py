from __future__ import annotations

import sqlite3
from pathlib import Path

from bond_portfolio_service.market_data.domain.models import Rating
from bond_portfolio_service.users.application.ports import UserGoalRepository
from bond_portfolio_service.users.domain.models import UserGoal


class SqliteUserGoalRepository(UserGoalRepository):
    def __init__(self, database_path: str) -> None:
        if database_path != ":memory:":
            Path(database_path).parent.mkdir(parents=True, exist_ok=True)
        self._connection = sqlite3.connect(database_path, check_same_thread=False)
        self._connection.row_factory = sqlite3.Row
        self._init_schema()

    def save(self, goal: UserGoal) -> UserGoal:
        with self._connection:
            self._connection.execute(
                """
                insert into user_goals (
                    user_id, investment_amount, investment_horizon_years, target_yield,
                    min_rating, max_issuer_share, tax_rate, commission_rate
                )
                values (?, ?, ?, ?, ?, ?, ?, ?)
                on conflict(user_id) do update set
                    investment_amount = excluded.investment_amount,
                    investment_horizon_years = excluded.investment_horizon_years,
                    target_yield = excluded.target_yield,
                    min_rating = excluded.min_rating,
                    max_issuer_share = excluded.max_issuer_share,
                    tax_rate = excluded.tax_rate,
                    commission_rate = excluded.commission_rate
                """,
                (
                    goal.user_id,
                    goal.investment_amount,
                    goal.investment_horizon_years,
                    goal.target_yield,
                    goal.min_rating.value,
                    goal.max_issuer_share,
                    goal.tax_rate,
                    goal.commission_rate,
                ),
            )
        return goal

    def get(self, user_id: str) -> UserGoal | None:
        row = self._connection.execute(
            """
            select user_id, investment_amount, investment_horizon_years, target_yield,
                   min_rating, max_issuer_share, tax_rate, commission_rate
            from user_goals
            where user_id = ?
            """,
            (user_id,),
        ).fetchone()
        if row is None:
            return None
        return UserGoal(
            user_id=row["user_id"],
            investment_amount=float(row["investment_amount"]),
            investment_horizon_years=float(row["investment_horizon_years"]),
            target_yield=float(row["target_yield"]),
            min_rating=Rating(row["min_rating"]),
            max_issuer_share=float(row["max_issuer_share"]),
            tax_rate=float(row["tax_rate"]),
            commission_rate=float(row["commission_rate"]),
        )

    def _init_schema(self) -> None:
        with self._connection:
            self._connection.execute(
                """
                create table if not exists user_goals (
                    user_id text primary key,
                    investment_amount real not null,
                    investment_horizon_years real not null,
                    target_yield real not null,
                    min_rating text not null,
                    max_issuer_share real not null,
                    tax_rate real not null,
                    commission_rate real not null
                )
                """
            )
