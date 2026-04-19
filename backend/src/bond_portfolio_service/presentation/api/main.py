from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from bond_portfolio_service.ai_assistant.application.explainer import PortfolioExplainer
from bond_portfolio_service.ai_assistant.presentation.api import create_ai_assistant_router
from bond_portfolio_service.auth.database import init_auth_database
from bond_portfolio_service.auth.router import router as auth_router
from bond_portfolio_service.broker_integrations.infrastructure.demo_gateway import (
    DemoBrokerPortfolioGateway,
)
from bond_portfolio_service.broker_integrations.presentation.api import create_broker_router
from bond_portfolio_service.market_data.application.ports import BondRepository
from bond_portfolio_service.market_data.infrastructure.cached_repository import CachedBondRepository
from bond_portfolio_service.market_data.infrastructure.cbr_adapter import CbrKeyRateProvider
from bond_portfolio_service.market_data.infrastructure.in_memory_repository import (
    InMemoryBondRepository,
)
from bond_portfolio_service.market_data.infrastructure.moex_iss_adapter import MoexIssBondRepository
from bond_portfolio_service.market_data.infrastructure.rating_provider import (
    ConfigurableRatingProvider,
)
from bond_portfolio_service.market_data.presentation.api import create_market_data_router
from bond_portfolio_service.notifications.application.events import EventDetector
from bond_portfolio_service.notifications.infrastructure.sqlite_repository import (
    SqliteNotificationRepository,
)
from bond_portfolio_service.notifications.presentation.api import create_notifications_router
from bond_portfolio_service.portfolio.application.analyze_portfolio import PortfolioAnalyzer
from bond_portfolio_service.portfolio.application.build_portfolio import PortfolioBuilder
from bond_portfolio_service.portfolio.infrastructure.sqlite_repository import (
    SqliteSavedPortfolioRepository,
)
from bond_portfolio_service.portfolio.presentation.api import create_portfolio_router
from bond_portfolio_service.rebalancing.application.rebalance import Rebalancer
from bond_portfolio_service.rebalancing.presentation.api import create_rebalancing_router
from bond_portfolio_service.screening.application.screener import BondScreener
from bond_portfolio_service.screening.presentation.api import create_screening_router
from bond_portfolio_service.shared.infrastructure.settings import AppSettings
from bond_portfolio_service.stress_test.application.stress import StressTester
from bond_portfolio_service.stress_test.presentation.api import create_stress_test_router
from bond_portfolio_service.users.infrastructure.sqlite_repository import SqliteUserGoalRepository
from bond_portfolio_service.users.presentation.api import create_users_router

WEB_DIR = Path(__file__).resolve().parents[1] / "web"


def create_app(settings: AppSettings | None = None) -> FastAPI:
    settings = settings or AppSettings.from_env()

    try:
        init_auth_database()
    except Exception as e:
        raise RuntimeError(f"Failed to initialize auth database: {e}") from e

    app = FastAPI(title="Bond Portfolio Service", version="0.2.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:3000",
            "http://localhost:8080",
            "http://127.0.0.1:3000",
            "http://127.0.0.1:8080",
            "https://eqwip.ru",
            "http://eqwip.ru",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.mount("/static", StaticFiles(directory=WEB_DIR), name="static")
    app.include_router(auth_router)

    bond_repository = _build_bond_repository(settings)
    saved_portfolio_repository = SqliteSavedPortfolioRepository(settings.database_path)
    user_goal_repository = SqliteUserGoalRepository(settings.database_path)
    notification_repository = SqliteNotificationRepository(settings.notification_database_path)
    screener = BondScreener()
    portfolio_builder = PortfolioBuilder(screener)
    portfolio_analyzer = PortfolioAnalyzer(EventDetector())
    stress_tester = StressTester()
    rebalancer = Rebalancer(portfolio_builder)
    explainer = PortfolioExplainer()
    broker_gateway = DemoBrokerPortfolioGateway(bond_repository)
    cbr_provider = CbrKeyRateProvider(base_url=settings.cbr_base_url)

    app.include_router(create_market_data_router(settings, bond_repository))
    app.include_router(create_broker_router(broker_gateway))
    app.include_router(create_screening_router(bond_repository, screener))
    app.include_router(
        create_portfolio_router(
            bond_repository,
            saved_portfolio_repository,
            user_goal_repository,
            portfolio_builder,
            portfolio_analyzer,
            explainer,
        )
    )
    app.include_router(create_stress_test_router(bond_repository, stress_tester, explainer))
    app.include_router(create_rebalancing_router(bond_repository, rebalancer))
    app.include_router(create_users_router(user_goal_repository))
    app.include_router(
        create_notifications_router(
            bond_repository,
            saved_portfolio_repository,
            user_goal_repository,
            portfolio_analyzer,
            notification_repository=notification_repository,
        )
    )
    app.include_router(
        create_ai_assistant_router(
            bond_repository,
            saved_portfolio_repository,
            user_goal_repository,
            portfolio_analyzer,
            explainer,
        )
    )

    @app.get("/health")
    def health() -> dict[str, str | bool]:
        from sqlalchemy import text
        from bond_portfolio_service.auth.database import SessionLocal

        db_ok = False
        try:
            db = SessionLocal()
            db.execute(text("SELECT 1"))
            db.close()
            db_ok = True
        except Exception:
            pass

        return {
            "status": "ok" if db_ok else "degraded",
            "database": db_ok,
        }

    @app.get("/market-data/key-rate")
    def key_rate() -> dict[str, object]:
        from datetime import date
        record = cbr_provider.current_key_rate()
        return {"date": record.date.isoformat(), "rate": record.rate}

    @app.get("/market-data/ticker")
    async def market_ticker() -> list[dict[str, object]]:
        import httpx
        from datetime import datetime

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                url = f"{settings.moex_base_url}/engines/stock/markets/bonds/boards/TQCB/securities.json"
                params = {
                    "iss.only": "securities,marketdata",
                    "securities.columns": "SECID,SHORTNAME,PREVPRICE",
                    "marketdata.columns": "SECID,LAST,CHANGE",
                    "limit": "20"
                }
                response = await client.get(url, params=params)
                response.raise_for_status()
                data = response.json()

                securities = data.get("securities", {}).get("data", [])
                marketdata = data.get("marketdata", {}).get("data", [])

                prices = {item[0]: item[1] for item in marketdata if len(item) >= 2}
                changes = {item[0]: item[2] for item in marketdata if len(item) >= 3}

                result = []
                for sec in securities:
                    if len(sec) >= 3:
                        secid = sec[0]
                        name = sec[1]
                        prev_price = sec[2] or 1000
                        last_price = prices.get(secid, prev_price)
                        change = changes.get(secid, 0) or 0
                        change_pct = (change / prev_price * 100) if prev_price else 0

                        result.append({
                            "symbol": secid,
                            "name": name,
                            "price": round(last_price, 2),
                            "change": round(change, 2),
                            "change_percent": round(change_pct, 2),
                            "timestamp": datetime.now().isoformat()
                        })

                return result[:15]
            except Exception:
                return []

    @app.get("/", include_in_schema=False)
    def web_app() -> FileResponse:
        return FileResponse(WEB_DIR / "index.html")

    return app


def _build_bond_repository(settings: AppSettings) -> BondRepository:
    rating_provider = ConfigurableRatingProvider()
    fallback = InMemoryBondRepository()
    if settings.market_data_source != "moex":
        return fallback
    return CachedBondRepository(
        primary=MoexIssBondRepository(
            base_url=settings.moex_base_url,
            boards=settings.moex_boards,
            rating_provider=rating_provider,
        ),
        fallback=fallback,
        ttl_seconds=settings.market_data_cache_ttl_seconds,
    )


app = create_app()
