# AGENTS.md

If this file disagrees with the code, the code wins: say so and fix this file.

## Commands

### Backend (`cd backend`)
- Install (dev): `pip install -e ".[dev]"`
- Run dev server: `uvicorn app.main:app --reload`
- Run migrations: `alembic upgrade head`
- Run tests: `pytest` (configured for `tests/` with `asyncio_mode = "auto"`)

### Frontend (`cd frontend`)
- Install: `npm install`
- Run dev server: `npm run dev`
- Build: `npm run build`
- Start production server: `npm run start`
- Lint: `npm run lint`
- Type-check: `npm run type-check`

## Deploy
- Frontend: Vercel (not in this repo's config). Backend: Render, from `render.yaml`:
- Service: `marketmind-api` (Python web service, `rootDir: backend`)
- Build: `pip install -e .`
- Pre-deploy: `alembic upgrade head`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Env vars with `sync: false` (`GEMINI_API_KEY`, `DATABASE_URL`, `REDIS_URL`, `ALLOWED_ORIGINS`) are set in the Render dashboard, never in `render.yaml`.

## Secrets & Security
- Local secrets live in `backend/.env` and `frontend/.env.local` (both gitignored; start from `backend/.env.example` and `frontend/.env.local.example`); production secrets live in the Render and Vercel dashboards.
- Never print, log, or commit secrets or `.env` files.
- This project is published. After every large change is approved, run the security-audit skill (quick or standard profile).

## Where Things Are
- `backend/app`: FastAPI application code
- `backend/alembic`: database migrations
- `backend/tests`: pytest test suite
- `frontend/app`: Next.js App Router pages and layouts
- `frontend/components`: UI components
- `frontend/lib`: frontend utilities and API helpers
- `frontend/store`: Zustand state stores
- `Context_Docs`: background `.docx` spec docs (gitignored, not part of codebase)
