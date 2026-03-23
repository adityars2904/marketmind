# MarketMind

**AI-Powered Financial Intelligence Platform** — A Bloomberg Terminal-lite web application powered by Google Gemini AI.

## Features

- 🕯️ **Advanced Charting**: Interactive candlestick charts with volume, timeframes (1d–max), and per-chart technical indicator toggles (EMA, VWAP, MACD, BB, RSI).
- 📊 **Deep Fundamentals**: Comprehensive data panels for valuation, profitability, growth, and balance sheet, plus new interactive charts for **Annual Revenue, Net Income, Seasonality, and Drawdown**.
- 🤖 **AI Analyst Report**: Professional-grade financial reports powered by Gemini, featuring 12 analysis fields including Investment Thesis, Bull/Bear Cases, Catalysts, and a 5-tier Outlook Rating.
- 📋 **Live Markets Dashboard**: Customizable grid monitoring system for tracking multiple assets simultaneously with real-time price updates.
- 📄 **PDF Export**: Generate and download professional PDF versions of AI Analyst reports on-the-fly.
- 📰 **News Intelligence**: Real-time news feed with AI-powered sentiment scoring (bullish/neutral/bearish).
- ⚙️ **Customizable Settings**: Dedicated settings page for theme management, default exchange/timeframe preferences, and indicator presets.
- 🌍 **Global Coverage**: Equities, crypto, commodities, FX, and indices.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Charts | TradingView Lightweight Charts, Recharts |
| State | Zustand (persisted to localStorage) |
| Backend | FastAPI, Python 3.11+, Jinja2 (Prompt Templates) |
| Database | PostgreSQL (Supabase) |
| Cache | Redis (Upstash) |
| AI | Google Gemini API (2.5 Flash / Flash-lite) |
| PDF | @react-pdf/renderer |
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
