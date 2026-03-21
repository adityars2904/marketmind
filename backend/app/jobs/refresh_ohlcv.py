"""Nightly OHLCV backfill job."""

from __future__ import annotations

import logging

logger = logging.getLogger("marketmind.jobs.refresh_ohlcv")


async def refresh_ohlcv_job():
    """
    Nightly cron job to backfill historical OHLCV data into PostgreSQL.
    This ensures 5Y/Max range queries hit the DB instead of Redis.
    """
    logger.info("Starting nightly OHLCV backfill")

    # In production, this would:
    # 1. Iterate over the symbols table
    # 2. Fetch 5Y daily OHLCV via yfinance
    # 3. Upsert into ohlcv_daily table
    # 4. Skip symbols updated within the last 24 hours

    logger.info("OHLCV backfill complete (stub)")
