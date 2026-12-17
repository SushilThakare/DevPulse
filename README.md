# DevPulse

GitHub-connected developer productivity dashboard. DevPulse pulls your GitHub activity, computes weekly stats, and uses an LLM (Gemini via the OpenAI-compatible API) to generate a weekly productivity report in the background.

## Stack

| Layer | Tech |
|---|---|
| API | Node.js, Express 5, TypeScript |
| Data | PostgreSQL + Prisma 7 (`@prisma/adapter-pg`) |
| Cache / queue | Redis + BullMQ |
| AI | LangChain.js + Gemini |
| Tests | Jest (`@swc/jest`) + Supertest |
| Containers | Docker multi-stage build + Docker Compose |

## Run locally

Prerequisites: Node 24+, Redis, PostgreSQL (local or Neon).

```bash
cd backend
cp .env.example .env        # fill in secrets
npm install
npx prisma generate
npx prisma db push          # create tables

npm run dev                 # API on http://localhost:5055
npm run worker:dev          # BullMQ worker, second terminal
```

To run the worker inside the API process instead, set `RUN_WORKER=true` and skip `worker:dev`.

## Run with Docker

```bash
docker compose up -d --build
curl http://localhost:5055/health
```

This starts Postgres, Redis, runs `prisma db push` once (`migrate`), then starts the API and the worker.
The API is published at `http://localhost:5055`; Postgres is on host port `5433` (to avoid clashing with other local projects); Redis is internal only.

```bash
docker compose logs -f backend worker
docker compose down
```

Compose overrides `DATABASE_URL` and `REDIS_URL` so the containers talk to each other rather than to the `.env` targets. Set `GITHUB_CALLBACK_URL` to `http://localhost:5055/api/auth/github/callback` in `.env` (and in your GitHub OAuth App) for login to work.

## Tests

```bash
cd backend
npm test               # 39 tests, 6 suites
npm run test:coverage  # with coverage table
```

Redis must be running for the cache tests. Tests mock Prisma, GitHub, and the queue, so no database or network access is needed.

## API

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | – | DB + Redis status, provider info |
| GET | `/api/auth/github` | – | Start GitHub OAuth |
| GET | `/api/auth/callback` | – | OAuth callback (alias `/github/callback`) |
| GET | `/api/auth/me` | JWT | Current user's public profile |
| GET | `/api/dashboard/stats` | JWT | Aggregated GitHub stats |
| GET | `/api/dashboard/activity` | JWT | Recent GitHub activity |
| GET | `/api/dashboard/repos` | JWT | Top repositories |
| GET | `/api/dashboard/ratelimit` | JWT | GitHub rate-limit status |
| POST | `/api/reports/generate` | JWT | Queue a weekly report (JSON body: `weekNumber`, `year`) |
| GET | `/api/reports/current-week` | JWT | Queue a report for the current ISO week |
| GET | `/api/reports/status/:reportId` | JWT | Poll report status |
| GET | `/api/reports` | JWT | List reports (`?status=`, `?limit=`) |
| GET | `/api/reports/snapshot/:weekNumber/:year` | JWT | Stored activity snapshot for a week |

JWT is sent as `Authorization: Bearer <token>`. The OAuth callback redirects to the frontend with `?token=<jwt>`.

## Environment variables

See `backend/.env.example` for the full list. Key ones:

- `PORT` (default `5055`), `FRONTEND_URL` (CORS + OAuth redirect target)
- `DATABASE_URL`, `REDIS_URL`
- `JWT_SECRET`, `JWT_EXPIRES_IN` (default `30d`)
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`
- `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`
