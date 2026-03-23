"""Pydantic BaseSettings — all environment variables loaded here."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Required
    gemini_api_key: str
    database_url: str  # Must include ?ssl=require for Supabase
    redis_url: str  # Upstash rediss:// URL
    allowed_origins: str = "http://localhost:3000"

    # Optional
    fmp_api_key: str | None = None
    alpha_vantage_key: str | None = None
    log_level: str = "INFO"

    # Cache TTLs (seconds)
    cache_ttl_quote_sec: int = 900       # 15 min
    cache_ttl_fundamentals_sec: int = 3600  # 1 hr
    cache_ttl_ai_sec: int = 3600          # 1 hr
    cache_ttl_news_sec: int = 1800        # 30 min
    cache_ttl_peers_sec: int = 21600      # 6 hr
    cache_ttl_ohlcv_sec: int = 3600       # 1 hr (short-range only; 5Y/Max uses Postgres only)

    max_watchlist_bulk: int = 20

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8", "extra": "ignore"}

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",")]


@lru_cache
def get_settings() -> Settings:
    return Settings()
