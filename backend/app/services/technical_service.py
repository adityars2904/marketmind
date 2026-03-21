"""Technical indicator computation using pandas-ta."""

from __future__ import annotations

import logging
from typing import Optional

import pandas as pd
import pandas_ta as ta

from app.models.schemas import Indicators

logger = logging.getLogger("marketmind.technical")


def compute_indicators(
    df: pd.DataFrame,
    interval: str = "1d",
) -> Indicators:
    """
    Compute RSI, MACD, Bollinger Bands, EMA-50, EMA-200, and optionally VWAP
    from an OHLCV DataFrame.

    The DataFrame must have columns: Open, High, Low, Close, Volume
    with a DatetimeIndex.
    """
    if df.empty or len(df) < 2:
        return Indicators()

    close = df["Close"].astype(float)
    high = df["High"].astype(float)
    low = df["Low"].astype(float)
    volume = df["Volume"].astype(float)

    # --- RSI (14-period) ---
    rsi_series = ta.rsi(close, length=14)
    rsi = _series_to_list(rsi_series, len(df))

    # --- MACD (12, 26, 9) ---
    macd_df = ta.macd(close, fast=12, slow=26, signal=9)
    if macd_df is not None and not macd_df.empty and len(macd_df) == len(df):
        macd_line = _series_to_list(macd_df.iloc[:, 0], len(df))
        macd_signal = _series_to_list(macd_df.iloc[:, 1], len(df))
        macd_hist = _series_to_list(macd_df.iloc[:, 2], len(df))
    else:
        macd_line = macd_signal = macd_hist = [None] * len(df)

    # --- Bollinger Bands (20, 2) ---
    bb_df = ta.bbands(close, length=20, std=2)
    if bb_df is not None and not bb_df.empty and len(bb_df) == len(df):
        bb_lower = _series_to_list(bb_df.iloc[:, 0], len(df))
        bb_mid = _series_to_list(bb_df.iloc[:, 1], len(df))
        bb_upper = _series_to_list(bb_df.iloc[:, 2], len(df))
    else:
        bb_upper = bb_mid = bb_lower = [None] * len(df)

    # --- EMA-50 and EMA-200 ---
    ema_50 = _series_to_list(ta.ema(close, length=50), len(df))
    ema_200 = _series_to_list(ta.ema(close, length=200), len(df))

    # --- VWAP (intraday only) ---
    vwap: Optional[list] = None
    is_intraday = interval in ("1m", "2m", "5m", "15m", "30m", "60m", "90m", "1h")
    if is_intraday and len(df) > 1:
        try:
            vwap_series = ta.vwap(high, low, close, volume)
            vwap = _series_to_list(vwap_series, len(df))
        except Exception as e:
            logger.debug(f"VWAP computation skipped: {e}")

    return Indicators(
        rsi=rsi,
        macd_line=macd_line,
        macd_signal=macd_signal,
        macd_hist=macd_hist,
        bb_upper=bb_upper,
        bb_mid=bb_mid,
        bb_lower=bb_lower,
        ema_50=ema_50,
        ema_200=ema_200,
        vwap=vwap,
    )


def _series_to_list(s: Optional[pd.Series], length: int) -> list[Optional[float]]:
    """Convert a pandas Series to a list, replacing NaN with None. Pad to length if missing."""
    if s is None or s.empty:
        return [None] * length
    lst = [round(float(v), 6) if pd.notna(v) else None for v in s]
    if len(lst) < length:
        return [None] * (length - len(lst)) + lst
    return lst
