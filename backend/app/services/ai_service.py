"""Gemini AI service — analysis generation and batch sentiment scoring."""

from __future__ import annotations

import asyncio
import json
import logging
from pathlib import Path
from datetime import datetime, timezone
from typing import Optional

import jinja2
from google import genai
import redis.asyncio as aioredis

from app.config import get_settings
from app.models.schemas import AnalystReportBlock, NewsItem
from app.services.cache_service import cache_get, cache_set, get_cache_key

logger = logging.getLogger("marketmind.ai")

# Gemini model identifiers with fallback cascade
# 2.5-flash/lite = 20 req/day free; 1.5-flash/8b = 1500 req/day free
FALLBACK_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-1.5-flash",
    "gemini-1.5-flash-8b",
]


def _get_client() -> genai.Client:
    settings = get_settings()
    return genai.Client(api_key=settings.gemini_api_key)


def _get_prompt_template(asset_class: str) -> jinja2.Template:
    """Load and return the Jinja2 prompt template for the asset class."""
    prompts_dir = Path(__file__).parent.parent / "prompts"
    env = jinja2.Environment(loader=jinja2.FileSystemLoader(prompts_dir))
    
    file_name = f"{asset_class}.j2"
    if not (prompts_dir / file_name).exists():
        file_name = "equity.j2"
        
    return env.get_template(file_name)


async def generate_analysis(
    symbol: str,
    data: dict,
    news: list[NewsItem],
    redis_client: Optional[aioredis.Redis] = None,
    refresh: bool = False,
) -> Optional[AnalystReportBlock]:
    """
    Generate AI analysis using Gemini.
    Caches result in Redis for 1 hour.
    """
    settings = get_settings()
    cache_key = get_cache_key("ai", symbol)

    # Check cache
    if redis_client and not refresh:
        cached = await cache_get(redis_client, cache_key)
        if cached:
            logger.debug(f"AI cache HIT for {symbol}")
            return AnalystReportBlock(**cached)

    # Build prompt
    asset_class = data.get("asset_class", "equity")
    template = _get_prompt_template(asset_class)

    info = data.get("info", {})
    quote = data.get("quote")
    fundamentals = data.get("fundamentals")

    headlines = "\n".join(
        [f"- {n.headline}" for n in news[:5]] if news else ["- No recent news available"]
    )

    prompt_data = {
        "symbol": symbol,
        "name": data.get("name", symbol),
        "exchange": data.get("exchange", ""),
        "price": quote.price if quote else "N/A",
        "change_pct": quote.change_pct if quote else "N/A",
        "market_cap": info.get("marketCap", "N/A"),
        "high_52w": info.get("fiftyTwoWeekHigh", "N/A"),
        "low_52w": info.get("fiftyTwoWeekLow", "N/A"),
        "pe_ratio": fundamentals.pe_ratio if fundamentals else "N/A",
        "eps_ttm": fundamentals.eps_ttm if fundamentals else "N/A",
        "revenue_growth": fundamentals.revenue_growth_yoy if fundamentals else "N/A",
        "net_margin": fundamentals.net_margin if fundamentals else "N/A",
        "analyst_rating": fundamentals.analyst_rating if fundamentals else "N/A",
        "target_price": fundamentals.target_price_mean if fundamentals else "N/A",
        "dividend_yield": fundamentals.dividend_yield if fundamentals else "N/A",
        "headlines": headlines,
    }

    prompt = template.render(**prompt_data)

    client = _get_client()
    for model_name in FALLBACK_MODELS:
        try:
            response = await asyncio.wait_for(
                asyncio.to_thread(
                    client.models.generate_content,
                    model=model_name,
                    contents=prompt,
                ),
                timeout=5.0,
            )

            if not response.text:
                continue

            raw_text = response.text.strip()
            # Extract JSON from response
            if raw_text.startswith("```"):
                raw_text = raw_text.split("```")[1]
                if raw_text.startswith("json"):
                    raw_text = raw_text[4:]

            parsed = json.loads(raw_text)

            analysis = AnalystReportBlock(
                summary=parsed.get("summary", "N/A"),
                price_action=parsed.get("price_action", "N/A"),
                bull_case=list(parsed.get("bull_case", []))[:3],
                bear_case=list(parsed.get("bear_case", []))[:3],
                key_risks=list(parsed.get("key_risks", []))[:3],
                investment_thesis=str(parsed.get("investment_thesis", "N/A")),
                valuation_commentary=str(parsed.get("valuation_commentary", "N/A")),
                catalysts=list(parsed.get("catalysts", []))[:3],
                outlook_rating=parsed.get("outlook_rating", "Neutral"),
                outlook_rationale=parsed.get("outlook_rationale", "N/A"),
                generated_at=datetime.now(timezone.utc).isoformat(),
                model=model_name,
            )

            # Cache for 1 hour
            if redis_client:
                await cache_set(
                    redis_client,
                    cache_key,
                    analysis.model_dump(),
                    ttl=settings.cache_ttl_ai_sec,
                )

            return analysis

        except Exception as e:
            logger.warning(f"AI analysis failed for {symbol} using {model_name}: {e}. Trying next model...")
            continue
            
    logger.error(f"All fallback models failed for {symbol}.")
    return None


async def score_news_sentiment(
    news: list[NewsItem],
    redis_client: Optional[aioredis.Redis] = None,
) -> list[NewsItem]:
    """
    Batch-score news headlines for sentiment using Gemini.
    Returns the same list with sentiment and sentiment_score populated.
    """
    if not news:
        return news

    # Build batch prompt
    headlines_text = "\n".join(
        [f"{i+1}. {item.headline}" for i, item in enumerate(news)]
    )

    prompt = f"""Score each headline for financial sentiment. Return a JSON array where each element has:
- "index": the headline number (1-based)
- "sentiment": "bullish" | "neutral" | "bearish"
- "score": float from -1.0 (very bearish) to 1.0 (very bullish)

Headlines:
{headlines_text}

Return ONLY the JSON array, no other text."""

    client = _get_client()
    for model_name in FALLBACK_MODELS:
        try:
            response = await asyncio.wait_for(
                asyncio.to_thread(
                    client.models.generate_content,
                    model=model_name,
                    contents=prompt,
                ),
                timeout=5.0,
            )

            if not response.text:
                continue

            raw_text = response.text.strip()
            if raw_text.startswith("```"):
                raw_text = raw_text.split("```")[1]
                if raw_text.startswith("json"):
                    raw_text = raw_text[4:]

            scores = json.loads(raw_text)

            for score_entry in scores:
                idx = score_entry.get("index", 0) - 1
                if 0 <= idx < len(news):
                    news[idx].sentiment = score_entry.get("sentiment", "neutral")
                    news[idx].sentiment_score = score_entry.get("score", 0.0)
            
            # Successfully scored, break out of fallback loop
            return news

        except Exception as e:
            logger.warning(f"Sentiment scoring failed using {model_name}: {e}. Trying next model...")
            continue
            
    logger.error("All fallback models failed for sentiment scoring.")

    return news
