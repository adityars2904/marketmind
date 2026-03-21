# MarketMind

**AI-Powered Financial Intelligence Platform** — A Bloomberg Terminal-lite web application powered by Claude AI.

## Features

- 🕯️ Interactive candlestick charts with volume and technical indicators
- 📊 Comprehensive fundamentals panel (valuation, profitability, growth, balance sheet, analyst)
- 🤖 AI-generated analysis powered by Claude (summary, bull/bear cases, outlook rating)
- 📰 News feed with AI sentiment scoring (bullish/neutral/bearish)
- 🔎 Stock screener with multi-filter support
- 📋 Watchlist with live price updates and sparklines
- 🌍 Global asset coverage: equities, crypto, commodities, FX, indices
- 🌓 Dark/light mode with instant switching

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Charts | TradingView Lightweight Charts |
| State | Zustand (persisted to localStorage) |
| Backend | FastAPI, Python 3.11+ |
| Database | PostgreSQL (Supabase) |
| Cache | Redis (Upstash) |
| AI | Anthropic Claude API |
| Deploy | Vercel (frontend) + Render.com (backend) |

## Getting Started

### Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env  # Fill in API keys
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
cp .env.local.example .env.local  # Set API URL
npm run dev
```

## License

MIT
