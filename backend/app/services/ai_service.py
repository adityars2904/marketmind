"""Gemini AI service — analysis generation and batch sentiment scoring."""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Optional

from google import genai
import redis.asyncio as aioredis

from app.config import get_settings
from app.models.schemas import AIAnalysisBlock, NewsItem
from app.services.cache_service import cache_get, cache_set, get_cache_key

logger = logging.getLogger("marketmind.ai")

# Gemini model identifiers with fallback cascade
FALLBACK_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3.0-flash",
]


def _get_client() -> genai.Client:
    settings = get_settings()
    return genai.Client(api_key=settings.gemini_api_key)


def _get_prompt_template(asset_class: str) -> str:
    """Return the prompt template for the given asset class."""
    templates = {
        "equity": """Analyze {symbol} ({name}), a {exchange}-listed equity.

Current Price: {price} | Change: {change_pct}%
P/E: {pe_ratio} | EPS: {eps_ttm} | Market Cap: {market_cap}
52W High: {high_52w} | 52W Low: {low_52w}
Revenue Growth: {revenue_growth} | Net Margin: {net_margin}
Analyst Rating: {analyst_rating} | Target: {target_price}

Recent Headlines:
{headlines}

Provide a JSON response with exactly this structure:
{{"summary": "2-3 sentence market overview",
"price_action": "1-2 sentence price action analysis",
"bull_case": ["point 1", "point 2", "point 3"],
"bear_case": ["point 1", "point 2", "point 3"],
"key_risks": ["risk 1", "risk 2"],
"outlook_rating": "Strong Buy|Buy|Neutral|Sell|Strong Sell",
"outlook_rationale": "1-2 sentence justification"}}""",

        "crypto": """Analyze {symbol} ({name}), a cryptocurrency.

Current Price: {price} | Change: {change_pct}%
Market Cap: {market_cap}
52W High: {high_52w} | 52W Low: {low_52w}

Recent Headlines:
{headlines}

Provide a JSON response with exactly this structure:
{{"summary": "2-3 sentence market overview",
"price_action": "1-2 sentence price action analysis",
"bull_case": ["point 1", "point 2", "point 3"],
"bear_case": ["point 1", "point 2", "point 3"],
"key_risks": ["risk 1", "risk 2"],
"outlook_rating": "Strong Buy|Buy|Neutral|Sell|Strong Sell",
"outlook_rationale": "1-2 sentence justification"}}""",

        "commodity": """Analyze {symbol} ({name}), a commodity.

Current Price: {price} | Change: {change_pct}%
52W High: {high_52w} | 52W Low: {low_52w}

Recent Headlines:
{headlines}

Provide a JSON response with exactly this structure:
{{"summary": "2-3 sentence market overview",
"price_action": "1-2 sentence price action analysis",
"bull_case": ["point 1", "point 2", "point 3"],
"bear_case": ["point 1", "point 2", "point 3"],
"key_risks": ["risk 1", "risk 2"],
"outlook_rating": "Strong Buy|Buy|Neutral|Sell|Strong Sell",
"outlook_rationale": "1-2 sentence justification"}}""",

        "fx": """Analyze {symbol} ({name}), a forex pair.

Current Price: {price} | Change: {change_pct}%
52W High: {high_52w} | 52W Low: {low_52w}

Recent Headlines:
{headlines}

Provide a JSON response with exactly this structure:
{{"summary": "2-3 sentence market overview",
"price_action": "1-2 sentence price action analysis",
"bull_case": ["point 1", "point 2", "point 3"],
"bear_case": ["point 1", "point 2", "point 3"],
"key_risks": ["risk 1", "risk 2"],
"outlook_rating": "Strong Buy|Buy|Neutral|Sell|Strong Sell",
"outlook_rationale": "1-2 sentence justification"}}""",

        "etf": """Analyze {symbol} ({name}), an ETF.

Current Price: {price} | Change: {change_pct}%
P/E: {pe_ratio} | Market Cap: {market_cap}
52W High: {high_52w} | 52W Low: {low_52w}
Dividend Yield: {dividend_yield}

Recent Headlines:
{headlines}

Provide a JSON response with exactly this structure:
{{"summary": "2-3 sentence market overview",
"price_action": "1-2 sentence price action analysis",
"bull_case": ["point 1", "point 2", "point 3"],
"bear_case": ["point 1", "point 2", "point 3"],
"key_risks": ["risk 1", "risk 2"],
"outlook_rating": "Strong Buy|Buy|Neutral|Sell|Strong Sell",
"outlook_rationale": "1-2 sentence justification"}}""",
    }
    return templates.get(asset_class, templates["equity"])


async def generate_analysis(
    symbol: str,
    data: dict,
    news: list[NewsItem],
    redis_client: Optional[aioredis.Redis] = None,
) -> Optional[AIAnalysisBlock]:
    """
    Generate AI analysis using Gemini.
    Caches result in Redis for 1 hour.
    """
    settings = get_settings()
    cache_key = get_cache_key("ai", symbol)

    # Check cache
    if redis_client:
        cached = await cache_get(redis_client, cache_key)
        if cached:
            logger.debug(f"AI cache HIT for {symbol}")
            return AIAnalysisBlock(**cached)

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

    prompt = template.format(**prompt_data)

    client = _get_client()
    for model_name in FALLBACK_MODELS:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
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

            analysis = AIAnalysisBlock(
                summary=parsed["summary"],
                price_action=parsed["price_action"],
                bull_case=parsed["bull_case"][:3],
                bear_case=parsed["bear_case"][:3],
                key_risks=parsed["key_risks"][:3],
                outlook_rating=parsed["outlook_rating"],
                outlook_rationale=parsed["outlook_rationale"],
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
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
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
