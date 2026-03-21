"""Unit tests for data_service — can run independently with pytest."""

import pytest
import pytest_asyncio

from app.services.data_service import (
    fetch_ticker_data,
    _classify_asset,
    TIME_RANGE_MAP,
)


class TestTimeRangeMap:
    def test_all_ranges_present(self):
        """Every supported range key maps to a period/interval pair."""
        expected = {"1d", "1wk", "1mo", "3mo", "6mo", "1y", "5y", "max"}
        assert set(TIME_RANGE_MAP.keys()) == expected

    def test_each_entry_has_period_and_interval(self):
        for key, val in TIME_RANGE_MAP.items():
            assert "period" in val, f"Missing 'period' in {key}"
            assert "interval" in val, f"Missing 'interval' in {key}"


class TestClassifyAsset:
    def test_crypto(self):
        assert _classify_asset("BTC-USD") == "crypto"
        assert _classify_asset("ETH-USD") == "crypto"

    def test_commodity(self):
        assert _classify_asset("GC=F") == "commodity"
        assert _classify_asset("CL=F") == "commodity"

    def test_fx(self):
        assert _classify_asset("EURUSD=X") == "fx"

    def test_index(self):
        assert _classify_asset("^GSPC") == "index"
        assert _classify_asset("^NSEI") == "index"

    def test_equity_default(self):
        assert _classify_asset("AAPL") == "equity"
        assert _classify_asset("RELIANCE.NS") == "equity"


class TestFetchTickerData:
    @pytest.mark.asyncio
    async def test_fetch_aapl_1mo(self):
        """Integration: fetching AAPL for 1 month should return valid data."""
        data = await fetch_ticker_data("AAPL", range_key="1mo", include_ai=False)
        assert data["symbol"] == "AAPL"
        assert data["asset_class"] == "equity"
        assert data["quote"] is not None
        assert data["ohlcv"] is not None
        assert len(data["ohlcv"].candles) > 0

    @pytest.mark.asyncio
    async def test_fetch_invalid_raises(self):
        """Invalid ticker should raise ValueError."""
        with pytest.raises(ValueError):
            await fetch_ticker_data("INVALIDXYZ999", range_key="1mo", include_ai=False)

    @pytest.mark.asyncio
    async def test_fetch_crypto(self):
        """BTC-USD should classify as crypto."""
        data = await fetch_ticker_data("BTC-USD", range_key="1mo", include_ai=False)
        assert data["asset_class"] == "crypto"
        assert data["currency"] == "USD"

    @pytest.mark.asyncio
    async def test_ohlcv_has_indicators(self):
        """OHLCV block should contain indicator arrays."""
        data = await fetch_ticker_data("MSFT", range_key="3mo", include_ai=False)
        indicators = data["ohlcv"].indicators
        assert hasattr(indicators, "rsi")
        assert hasattr(indicators, "macd_line")
        assert hasattr(indicators, "ema_50")
