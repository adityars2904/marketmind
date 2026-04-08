"""FastAPI app init, CORS, router registration, APScheduler startup."""

import logging
from contextlib import asynccontextmanager

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.dependencies import close_db, close_redis

logger = logging.getLogger("marketmind")


# ---------------------------------------------------------------------------
# Lifespan — APScheduler + resource cleanup
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()

    # Configure logging
    logging.basicConfig(level=getattr(logging, settings.log_level.upper(), logging.INFO))
    logger.info("MarketMind backend starting up")

    # Start APScheduler
    scheduler = AsyncIOScheduler()
    from app.jobs.refresh_symbols import refresh_symbols_job
    from app.jobs.refresh_ohlcv import refresh_ohlcv_job
    scheduler.add_job(refresh_symbols_job, "cron", hour=2, minute=0)
    scheduler.add_job(refresh_ohlcv_job, "cron", hour=3, minute=0)
    scheduler.start()
    logger.info("APScheduler started with nightly jobs")

    yield

    # Shutdown
    scheduler.shutdown(wait=False)
    await close_db()
    await close_redis()
    logger.info("MarketMind backend shut down")


# ---------------------------------------------------------------------------
# App creation
# ---------------------------------------------------------------------------
app = FastAPI(
    title="MarketMind API",
    description="Bloomberg Terminal-lite financial intelligence API",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS — MUST be registered before all routers
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Router registration — all routers prefixed /api/v1
# ---------------------------------------------------------------------------
from app.routers import health, ticker, peers, search, screener, watchlist, market, analysis  # noqa: E402
from app.routers import settings as settings_router  # noqa: E402
from app.routers import watchlist_server, portfolio, alerts  # noqa: E402

app.include_router(health.router, prefix="/api/v1", tags=["health"])
app.include_router(ticker.router, prefix="/api/v1", tags=["ticker"])
app.include_router(peers.router, prefix="/api/v1", tags=["peers"])
app.include_router(search.router, prefix="/api/v1", tags=["search"])
app.include_router(screener.router, prefix="/api/v1", tags=["screener"])
app.include_router(watchlist.router, prefix="/api/v1", tags=["watchlist"])
app.include_router(market.router, prefix="/api/v1", tags=["market"])
app.include_router(settings_router.router, prefix="/api/v1", tags=["settings"])
app.include_router(analysis.router, prefix="/api", tags=["analysis"])
app.include_router(watchlist_server.router, prefix="/api/v1", tags=["watchlists_server"])
app.include_router(portfolio.router, prefix="/api/v1", tags=["portfolio"])
app.include_router(alerts.router, prefix="/api/v1", tags=["alerts"])
