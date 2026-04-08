"""SQLAlchemy table definitions."""

from datetime import date, datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    JSON,
    Integer,
)
from sqlalchemy.orm import DeclarativeBase, relationship


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id = Column(String(50), primary_key=True)
    theme = Column(String(20), nullable=False, default="system")
    default_exchange = Column(String(20), nullable=False, default="GLOBAL")
    default_time_range = Column(String(10), nullable=False, default="1y")
    default_indicators = Column(JSON, nullable=False, default=list)
    watchlist_view = Column(String(20), nullable=False, default="table")
    currency_display = Column(String(10), nullable=False, default="local")
    default_report_section = Column(String(30), nullable=False, default="thesis")
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
    
    watchlists = relationship("Watchlist", back_populates="user", cascade="all, delete-orphan")
    portfolio_snapshots = relationship("PortfolioSnapshot", back_populates="user", cascade="all, delete-orphan")
    price_alerts = relationship("PriceAlert", back_populates="user", cascade="all, delete-orphan")


class Watchlist(Base):
    __tablename__ = "watchlists"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(String(50), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    is_default = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="watchlists")
    items = relationship("WatchlistItem", back_populates="watchlist", cascade="all, delete-orphan", order_by="WatchlistItem.sort_order")


class WatchlistItem(Base):
    __tablename__ = "watchlist_items"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    watchlist_id = Column(BigInteger, ForeignKey("watchlists.id", ondelete="CASCADE"), nullable=False, index=True)
    symbol = Column(String(32), ForeignKey("symbols.symbol", ondelete="CASCADE"), nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)

    watchlist = relationship("Watchlist", back_populates="items")
    # symbol_details = relationship("Symbol")


class PortfolioSnapshot(Base):
    __tablename__ = "portfolio_snapshots"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(String(50), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    symbol = Column(String(32), ForeignKey("symbols.symbol", ondelete="CASCADE"), nullable=False)
    quantity = Column(Numeric(18, 6), nullable=False)
    average_cost = Column(Numeric(18, 6), nullable=False)
    snapshot_date = Column(Date, nullable=False, default=date.today)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)

    user = relationship("User", back_populates="portfolio_snapshots")


class PriceAlert(Base):
    __tablename__ = "price_alerts"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(String(50), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    symbol = Column(String(32), ForeignKey("symbols.symbol", ondelete="CASCADE"), nullable=False)
    condition = Column(String(20), nullable=False)  # "above", "below"
    target_price = Column(Numeric(18, 6), nullable=False)
    is_triggered = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
    triggered_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="price_alerts")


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
