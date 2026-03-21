"""Unit tests for ai_service — can run independently with pytest."""

import pytest

from app.services.ai_service import (
    _get_prompt_template,
    CLAUDE_ANALYSIS_MODEL,
    CLAUDE_SENTIMENT_MODEL,
)
from app.models.schemas import NewsItem


class TestModelIdentifiers:
    def test_analysis_model_exact_string(self):
        """Model identifier must be the exact Claude API string."""
        assert CLAUDE_ANALYSIS_MODEL == "claude-3-5-sonnet-20241022"

    def test_sentiment_model_exact_string(self):
        assert CLAUDE_SENTIMENT_MODEL == "claude-3-haiku-20240307"


class TestPromptTemplates:
    def test_equity_template_exists(self):
        t = _get_prompt_template("equity")
        assert "P/E" in t
        assert "{symbol}" in t
        assert "bull_case" in t

    def test_crypto_template_exists(self):
        t = _get_prompt_template("crypto")
        assert "cryptocurrency" in t
        assert "{symbol}" in t

    def test_commodity_template(self):
        t = _get_prompt_template("commodity")
        assert "commodity" in t

    def test_fx_template(self):
        t = _get_prompt_template("fx")
        assert "forex" in t

    def test_etf_template(self):
        t = _get_prompt_template("etf")
        assert "ETF" in t

    def test_unknown_falls_back_to_equity(self):
        t = _get_prompt_template("unknown_class")
        equity_t = _get_prompt_template("equity")
        assert t == equity_t

    def test_all_templates_require_json_structure(self):
        for asset_class in ["equity", "crypto", "commodity", "fx", "etf"]:
            t = _get_prompt_template(asset_class)
            assert "summary" in t
            assert "bull_case" in t
            assert "bear_case" in t
            assert "outlook_rating" in t

    def test_template_formatting(self):
        """Template should be formattable without errors."""
        t = _get_prompt_template("equity")
        result = t.format(
            symbol="AAPL",
            name="Apple Inc.",
            exchange="NASDAQ",
            price=175.5,
            change_pct=1.23,
            market_cap="2.8T",
            high_52w=199,
            low_52w=140,
            pe_ratio=28.5,
            eps_ttm=6.15,
            revenue_growth="2.1%",
            net_margin="25.3%",
            analyst_rating="buy",
            target_price=195,
            dividend_yield="0.5%",
            headlines="- Apple beats earnings\n- New iPhone launch",
        )
        assert "AAPL" in result
        assert "Apple Inc." in result


class TestNewsItemSentiment:
    def test_news_item_accepts_sentiment(self):
        item = NewsItem(
            headline="Test headline",
            sentiment="bullish",
            sentiment_score=0.85,
        )
        assert item.sentiment == "bullish"
        assert item.sentiment_score == 0.85

    def test_news_item_defaults_null(self):
        item = NewsItem(headline="Test headline")
        assert item.sentiment is None
        assert item.sentiment_score is None
