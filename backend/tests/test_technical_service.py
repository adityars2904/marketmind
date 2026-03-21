"""Unit tests for technical_service — can run independently with pytest."""

import pytest
import pandas as pd

from app.services.technical_service import compute_indicators
from app.models.schemas import Indicators


def _make_sample_df(rows: int = 60) -> pd.DataFrame:
    """Create a synthetic OHLCV DataFrame for indicator testing."""
    import numpy as np

    np.random.seed(42)
    dates = pd.date_range("2024-01-01", periods=rows, freq="D")
    close = 150 + np.cumsum(np.random.randn(rows) * 2)
    return pd.DataFrame(
        {
            "Open": close - np.abs(np.random.randn(rows)),
            "High": close + np.abs(np.random.randn(rows)),
            "Low": close - np.abs(np.random.randn(rows)) - 0.5,
            "Close": close,
            "Volume": (np.random.rand(rows) * 1e6 + 5e5).astype(int),
        },
        index=dates,
    )


class TestComputeIndicators:
    def test_returns_indicators_model(self):
        df = _make_sample_df(60)
        result = compute_indicators(df, interval="1d")
        assert isinstance(result, Indicators)

    def test_rsi_length(self):
        df = _make_sample_df(60)
        result = compute_indicators(df, interval="1d")
        assert len(result.rsi) == len(df)

    def test_rsi_values_in_range(self):
        df = _make_sample_df(60)
        result = compute_indicators(df, interval="1d")
        for val in result.rsi:
            if val is not None:
                assert 0 <= val <= 100, f"RSI out of range: {val}"

    def test_macd_populated(self):
        df = _make_sample_df(60)
        result = compute_indicators(df, interval="1d")
        assert len(result.macd_line) == len(df)
        assert len(result.macd_signal) == len(df)
        assert len(result.macd_hist) == len(df)

    def test_bollinger_bands(self):
        df = _make_sample_df(60)
        result = compute_indicators(df, interval="1d")
        assert len(result.bb_upper) == len(df)
        assert len(result.bb_mid) == len(df)
        assert len(result.bb_lower) == len(df)
        # Upper should be >= mid >= lower where all are non-None
        for u, m, l in zip(result.bb_upper, result.bb_mid, result.bb_lower):
            if u is not None and m is not None and l is not None:
                assert u >= m >= l

    def test_ema_50_200(self):
        df = _make_sample_df(250)
        result = compute_indicators(df, interval="1d")
        assert len(result.ema_50) == len(df)
        assert len(result.ema_200) == len(df)

    def test_vwap_none_for_daily(self):
        df = _make_sample_df(60)
        result = compute_indicators(df, interval="1d")
        assert result.vwap is None

    def test_vwap_present_for_intraday(self):
        df = _make_sample_df(60)
        result = compute_indicators(df, interval="5m")
        assert result.vwap is not None
        assert len(result.vwap) == len(df)

    def test_empty_df_returns_empty_indicators(self):
        df = pd.DataFrame(columns=["Open", "High", "Low", "Close", "Volume"])
        result = compute_indicators(df, interval="1d")
        assert len(result.rsi) == 0
        assert len(result.macd_line) == 0

    def test_short_df_no_crash(self):
        """A DataFrame shorter than any indicator window should not crash."""
        df = _make_sample_df(5)
        result = compute_indicators(df, interval="1d")
        assert len(result.rsi) == 5
        # All RSI values likely None for 5 bars with a 14-period window
        assert all(v is None for v in result.rsi)
