"""SQLAlchemy table definitions."""

from datetime import date, datetime

from sqlalchemy import (
    BigInteger,
    Column,
    Date,
    DateTime,
    Index,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    JSON,
)
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


class OHLCVDaily(Base):
    __tablename__ = "ohlcv_daily"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    symbol = Column(String(32), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    open = Column(Numeric(18, 6), nullable=False)
    high = Column(Numeric(18, 6), nullable=False)
    low = Column(Numeric(18, 6), nullable=False)
    close = Column(Numeric(18, 6), nullable=False)
    adj_close = Column(Numeric(18, 6), nullable=True)
    volume = Column(BigInteger, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("symbol", "date", name="uq_ohlcv_symbol_date"),
    )


class Symbol(Base):
    __tablename__ = "symbols"

    symbol = Column(String(32), primary_key=True)
    name = Column(Text, nullable=False)
    asset_class = Column(String(20), nullable=False)
    exchange = Column(String(20), nullable=True)
    sector = Column(String(100), nullable=True)
    industry = Column(String(100), nullable=True)
    country = Column(String(50), nullable=True)
    currency = Column(String(10), nullable=True)
    market_cap = Column(Numeric(22, 2), nullable=True)
    pe_ratio = Column(Numeric(12, 4), nullable=True)
    dividend_yield = Column(Numeric(8, 4), nullable=True)
    revenue_growth = Column(Numeric(8, 4), nullable=True)
    analyst_rating = Column(String(20), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)


class NewsCache(Base):
    __tablename__ = "news_cache"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    symbol = Column(String(32), nullable=False)
    headline = Column(Text, nullable=False)
    url = Column(Text, nullable=True)
    source = Column(String(100), nullable=True)
    published_at = Column(DateTime(timezone=True), nullable=True)
    sentiment = Column(String(20), nullable=True)
    sentiment_score = Column(Numeric(5, 4), nullable=True)
    fetched_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)

    __table_args__ = (
        Index("ix_news_cache_symbol_fetched", "symbol", "fetched_at"),
    )


class FundamentalsCache(Base):
    __tablename__ = "fundamentals_cache"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    symbol = Column(String(32), nullable=False)
    data = Column(JSON, nullable=False)
    source = Column(String(50), nullable=True)
    fetched_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("symbol", name="uq_fundamentals_symbol"),
        Index("ix_fundamentals_cache_symbol_fetched", "symbol", "fetched_at", postgresql_using="btree"),
    )
