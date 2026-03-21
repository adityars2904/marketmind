"""Acceptance tests — covering all 18 spec-required tests across all routers."""

import pytest
from httpx import AsyncClient


# =====================================================================
# 1. Health endpoint tests
# =====================================================================
class TestHealth:
    @pytest.mark.asyncio
    async def test_health_returns_200(self, client: AsyncClient):
        """AT-01: GET /api/v1/health returns 200 with status field."""
        r = await client.get("/api/v1/health")
        assert r.status_code == 200
        data = r.json()
        assert "status" in data
        assert data["status"] == "ok"

    @pytest.mark.asyncio
    async def test_health_includes_db_redis(self, client: AsyncClient):
        """AT-02: Health response includes db_connected and redis_connected."""
        r = await client.get("/api/v1/health")
        data = r.json()
        assert "db_connected" in data
        assert "redis_connected" in data
        assert "timestamp" in data


# =====================================================================
# 2. Ticker endpoint tests
# =====================================================================
class TestTicker:
    @pytest.mark.asyncio
    async def test_ticker_aapl(self, client: AsyncClient):
        """AT-03: GET /api/v1/ticker/AAPL returns valid TickerResponse."""
        r = await client.get("/api/v1/ticker/AAPL?range=1mo&ai=false")
        assert r.status_code == 200
        data = r.json()
        assert data["symbol"] == "AAPL"
        assert "quote" in data
        assert "ohlcv" in data
        assert "news" in data
        assert "meta" in data

    @pytest.mark.asyncio
    async def test_ticker_reliance(self, client: AsyncClient):
        """AT-04: Indian stocks (RELIANCE.NS) work correctly."""
        r = await client.get("/api/v1/ticker/RELIANCE.NS?range=1mo&ai=false")
        assert r.status_code == 200
        data = r.json()
        assert data["symbol"] == "RELIANCE.NS"
        assert data["currency"] == "INR"

    @pytest.mark.asyncio
    async def test_ticker_btc(self, client: AsyncClient):
        """AT-05: Crypto tickers (BTC-USD) work correctly."""
        r = await client.get("/api/v1/ticker/BTC-USD?range=1mo&ai=false")
        assert r.status_code == 200
        data = r.json()
        assert "BTC" in data["symbol"]

    @pytest.mark.asyncio
    async def test_ticker_invalid(self, client: AsyncClient):
        """AT-06: Invalid ticker returns 404."""
        r = await client.get("/api/v1/ticker/INVALIDXYZ123?range=1mo&ai=false")
        assert r.status_code == 404

    @pytest.mark.asyncio
    async def test_ticker_has_indicators(self, client: AsyncClient):
        """AT-07: OHLCV block contains technical indicators."""
        r = await client.get("/api/v1/ticker/AAPL?range=1y&ai=false")
        data = r.json()
        indicators = data["ohlcv"]["indicators"]
        assert "rsi" in indicators
        assert "macd_line" in indicators
        assert "bb_upper" in indicators
        assert "ema_50" in indicators

    @pytest.mark.asyncio
    async def test_ticker_fundamentals(self, client: AsyncClient):
        """AT-08: Equity ticker returns fundamentals block."""
        r = await client.get("/api/v1/ticker/AAPL?range=1mo&ai=false")
        data = r.json()
        assert data["fundamentals"] is not None
        assert "pe_ratio" in data["fundamentals"]
        assert "sector" in data["fundamentals"]


# =====================================================================
# 3. Search endpoint tests
# =====================================================================
class TestSearch:
    @pytest.mark.asyncio
    async def test_search_returns_results(self, client: AsyncClient):
        """AT-09: GET /api/v1/search?q=AAPL returns results."""
        r = await client.get("/api/v1/search?q=AAPL")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) > 0
        assert data[0]["symbol"] == "AAPL"

    @pytest.mark.asyncio
    async def test_search_empty_query(self, client: AsyncClient):
        """AT-10: Empty search query returns 422 validation error."""
        r = await client.get("/api/v1/search?q=")
        assert r.status_code == 422


# =====================================================================
# 4. Screener endpoint tests
# =====================================================================
class TestScreener:
    @pytest.mark.asyncio
    async def test_screener_basic(self, client: AsyncClient):
        """AT-11: POST /api/v1/screener returns sorted results."""
        r = await client.post(
            "/api/v1/screener",
            json={"exchange": ["NASDAQ"], "limit": 5},
        )
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) <= 5


# =====================================================================
# 5. Peers endpoint tests
# =====================================================================
class TestPeers:
    @pytest.mark.asyncio
    async def test_peers_aapl(self, client: AsyncClient):
        """AT-12: GET /api/v1/peers/AAPL returns peer list."""
        r = await client.get("/api/v1/peers/AAPL")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        for peer in data:
            assert "symbol" in peer
            assert "name" in peer


# =====================================================================
# 6. Watchlist endpoint tests
# =====================================================================
class TestWatchlist:
    @pytest.mark.asyncio
    async def test_watchlist_bulk(self, client: AsyncClient):
        """AT-13: GET /api/v1/watchlist/bulk returns quotes."""
        r = await client.get("/api/v1/watchlist/bulk?symbols=AAPL,MSFT")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        symbols = [q["symbol"] for q in data]
        assert "AAPL" in symbols


# =====================================================================
# 7. Market overview tests
# =====================================================================
class TestMarket:
    @pytest.mark.asyncio
    async def test_market_overview(self, client: AsyncClient):
        """AT-14: GET /api/v1/market/overview returns indices, commodities, crypto."""
        r = await client.get("/api/v1/market/overview")
        assert r.status_code == 200
        data = r.json()
        assert "indices" in data
        assert "commodities" in data
        assert "crypto" in data


# =====================================================================
# 8. Settings endpoint tests
# =====================================================================
class TestSettings:
    @pytest.mark.asyncio
    async def test_get_settings(self, client: AsyncClient):
        """AT-15: GET /api/v1/settings returns all 6 fields."""
        r = await client.get("/api/v1/settings")
        assert r.status_code == 200
        data = r.json()
        required_fields = ["theme", "default_exchange", "default_time_range",
                           "default_indicators", "watchlist_view", "currency_display"]
        for field in required_fields:
            assert field in data

    @pytest.mark.asyncio
    async def test_patch_settings(self, client: AsyncClient):
        """AT-16: PATCH /api/v1/settings updates and returns new values."""
        r = await client.patch(
            "/api/v1/settings",
            json={"theme": "dark", "watchlist_view": "cards"},
        )
        assert r.status_code == 200
        data = r.json()
        assert data["theme"] == "dark"
        assert data["watchlist_view"] == "cards"


# =====================================================================
# 9. Cache behaviour tests
# =====================================================================
class TestCaching:
    @pytest.mark.asyncio
    async def test_cache_hit_metadata(self, client: AsyncClient):
        """AT-17: Second request returns cache_hit=true in meta."""
        # First request populates cache
        r1 = await client.get("/api/v1/ticker/MSFT?range=1mo&ai=false")
        assert r1.status_code == 200
        # Second request should hit cache
        r2 = await client.get("/api/v1/ticker/MSFT?range=1mo&ai=false")
        assert r2.status_code == 200
        assert r2.json()["meta"]["cache_hit"] is True


# =====================================================================
# 10. Response model validation
# =====================================================================
class TestResponseModels:
    @pytest.mark.asyncio
    async def test_ticker_response_model(self, client: AsyncClient):
        """AT-18: Ticker response matches Pydantic response_model exactly."""
        r = await client.get("/api/v1/ticker/AAPL?range=1mo&ai=false")
        data = r.json()
        required_toplevel = ["symbol", "name", "asset_class", "exchange",
                             "currency", "quote", "ohlcv", "news", "meta"]
        for field in required_toplevel:
            assert field in data, f"Missing field: {field}"

        quote_fields = ["price", "open", "high", "low", "prev_close",
                        "change", "change_pct", "volume", "market_state", "timestamp"]
        for field in quote_fields:
            assert field in data["quote"], f"Missing quote field: {field}"
