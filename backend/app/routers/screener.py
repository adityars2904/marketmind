"""POST /api/v1/screener — stock screener endpoint."""

from __future__ import annotations

import logging

from fastapi import APIRouter

from app.models.schemas import ScreenerFilter, ScreenerResult
from app.services.screener_service import run_screener

logger = logging.getLogger("marketmind.screener")
router = APIRouter()


@router.post("/screener", response_model=list[ScreenerResult])
async def screener(filter: ScreenerFilter) -> list[ScreenerResult]:
    results = await run_screener(filter)
    return results
