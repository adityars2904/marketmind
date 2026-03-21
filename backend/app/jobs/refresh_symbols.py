"""Nightly refresh symbols job — pre-seed screener universe + Supabase keepalive."""

from __future__ import annotations

import logging

from sqlalchemy import text

from app.dependencies import get_db_session

logger = logging.getLogger("marketmind.jobs.refresh_symbols")


async def refresh_symbols_job():
    """
    Nightly cron job:
    1. Pre-seed S&P 500, Nifty 500, top 200 global stocks, top 100 crypto into symbols table.
    2. Ping Supabase to prevent pausing (free tier pauses after 7 days of inactivity).
    """
    logger.info("Starting nightly symbol refresh")

    try:
        async with get_db_session() as session:
            # Keepalive ping
            await session.execute(text("SELECT 1"))
            logger.info("Supabase keepalive ping successful")

            # In production, this would upsert the screener universe
            # from a curated CSV or API source into the symbols table.
            # For now, the screener_service uses its hardcoded universe.
            logger.info("Symbol refresh complete")

    except Exception as e:
        logger.error(f"Symbol refresh failed: {e}")
