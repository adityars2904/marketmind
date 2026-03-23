"""POST /api/analysis/compare — AI-powered ticker comparison."""

from __future__ import annotations

import asyncio
import json
import logging
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from jinja2 import Environment, FileSystemLoader
from google import genai

from app.config import get_settings
from app.services.data_service import fetch_ticker_data

logger = logging.getLogger("marketmind.analysis")
router = APIRouter()

# Load Jinja2 prompt templates
PROMPT_DIR = Path(__file__).resolve().parent.parent / "prompts"
jinja_env = Environment(loader=FileSystemLoader(str(PROMPT_DIR)))

# Use the cheapest model in the cascade for structured comparisons
COMPARE_MODEL = "gemini-2.5-flash-lite"


class CompareRequest(BaseModel):
    t1: str
    t2: str


class MetricVerdict(BaseModel):
    metric: str
    t1_value: str
    t2_value: str
    winner: str


class CompareResponse(BaseModel):
    winner: str
    reasoning: str
    metric_verdicts: list[MetricVerdict]


def _extract_metrics(data: dict) -> dict:
    """Extract key metrics from ticker data for the comparison prompt."""
    info = data.get("info", {})
    f = data.get("fundamentals")
    q = data.get("quote")
    return {
        "symbol": data.get("symbol", ""),
        "name": data.get("name", ""),
        "price": q.price if q else "N/A",
        "pe": f.pe_ratio if f else "N/A",
        "fwd_pe": f.forward_pe if f else "N/A",
        "eps": f.eps_ttm if f else "N/A",
        "rev_growth": f"{f.revenue_growth_yoy:.1%}" if f and f.revenue_growth_yoy else "N/A",
        "gross_margin": f"{f.gross_margin:.1%}" if f and f.gross_margin else "N/A",
        "net_margin": f"{f.net_margin:.1%}" if f and f.net_margin else "N/A",
        "roe": f"{f.roe:.1%}" if f and f.roe else "N/A",
        "de": f.debt_to_equity if f else "N/A",
        "mcap": info.get("marketCap", "N/A"),
        "rating": f.analyst_rating if f else "N/A",
    }


@router.post("/analysis/compare", response_model=CompareResponse)
async def compare_tickers(req: CompareRequest):
    """Compare two tickers using Gemini AI (flash-lite model)."""
    t1_sym = req.t1.upper().strip()
    t2_sym = req.t2.upper().strip()

    if t1_sym == t2_sym:
        raise HTTPException(status_code=400, detail="Cannot compare a ticker with itself")

    # Fetch both tickers in parallel
    try:
        d1, d2 = await asyncio.gather(
            fetch_ticker_data(t1_sym, range_key="1y", include_ai=False),
            fetch_ticker_data(t2_sym, range_key="1y", include_ai=False),
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    m1 = _extract_metrics(d1)
    m2 = _extract_metrics(d2)

    # Render prompt
    template = jinja_env.get_template("compare.j2")
    prompt = template.render(
        t1_symbol=t1_sym, t1_name=m1["name"], t1_price=m1["price"],
        t1_pe=m1["pe"], t1_fwd_pe=m1["fwd_pe"], t1_eps=m1["eps"],
        t1_rev_growth=m1["rev_growth"], t1_gross_margin=m1["gross_margin"],
        t1_net_margin=m1["net_margin"], t1_roe=m1["roe"],
        t1_de=m1["de"], t1_mcap=m1["mcap"], t1_rating=m1["rating"],
        t2_symbol=t2_sym, t2_name=m2["name"], t2_price=m2["price"],
        t2_pe=m2["pe"], t2_fwd_pe=m2["fwd_pe"], t2_eps=m2["eps"],
        t2_rev_growth=m2["rev_growth"], t2_gross_margin=m2["gross_margin"],
        t2_net_margin=m2["net_margin"], t2_roe=m2["roe"],
        t2_de=m2["de"], t2_mcap=m2["mcap"], t2_rating=m2["rating"],
    )

    # Call Gemini with timeout
    settings = get_settings()
    client = genai.Client(api_key=settings.gemini_api_key)

    try:
        response = await asyncio.wait_for(
            asyncio.to_thread(
                client.models.generate_content,
                model=COMPARE_MODEL,
                contents=prompt,
            ),
            timeout=10.0,
        )
    except (asyncio.TimeoutError, Exception) as e:
        logger.error(f"Compare AI call failed: {e}")
        raise HTTPException(status_code=503, detail="AI comparison temporarily unavailable")

    if not response.text:
        raise HTTPException(status_code=503, detail="AI returned empty response")

    raw = response.text.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        raise HTTPException(status_code=503, detail="AI returned invalid JSON")

    return CompareResponse(
        winner=parsed.get("winner", ""),
        reasoning=parsed.get("reasoning", ""),
        metric_verdicts=[
            MetricVerdict(**v) for v in parsed.get("metric_verdicts", [])
        ],
    )
