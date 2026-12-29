# DevPulse

**Your week on GitHub, on one screen.** Stats, streaks, and an AI-written weekly report — generated in the background while you keep working.

[![Open Live Demo](https://img.shields.io/badge/Live_Demo-Open_App-f2b544?style=for-the-badge)](https://YOUR-LIVE-DEMO-URL)
[![Watch Demo](https://img.shields.io/badge/Demo_Video-2_min_walkthrough-111318?style=for-the-badge)](https://YOUR-DEMO-VIDEO-URL)
[![CI](https://github.com/SushilThakare/DevPulse/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/SushilThakare/DevPulse/actions/workflows/deploy.yml)

> Free-tier hosted — the first load may take 30–60s while the API wakes up.

<!-- Replace before publishing: YOUR-LIVE-DEMO-URL, YOUR-DEMO-VIDEO-URL, docs/dashboard.png, docs/reports.png, YOUR-RENDER-URL -->

| Dashboard | Weekly reports |
|---|---|
| ![DevPulse dashboard](docs/dashboard.png) | ![DevPulse weekly reports](docs/reports.png) |

## What is this?

A developer's GitHub activity is scattered across commits, PRs, issues, and streaks — and none of it tells you how your week actually went. **DevPulse** connects to your GitHub account, pulls it into one calm dashboard, and writes a personalized weekly review with an AI: summary, highlights, suggestions, and a score. Every number is real; nothing is mocked.

## Tech stack

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) ![Express](https://img.shields.io/badge/Express_5-000000?style=flat-square&logo=express&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white) ![Prisma](https://img.shields.io/badge/Prisma_7-2D3748?style=flat-square&logo=prisma&logoColor=white) ![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white) ![BullMQ](https://img.shields.io/badge/BullMQ-FF6B6B?style=flat-square&logo=redis&logoColor=white) ![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=flat-square&logo=langchain&logoColor=white) ![Gemini](https://img.shields.io/badge/Gemini-8E75B2?style=flat-square&logo=google&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)

## Features

- **Sign in with GitHub** — OAuth login, one click, your data only.
- **Weekly pulse** — commits, PRs, issues, stars, longest streak, top language, active repos.
- **Live activity feed** — recent GitHub events and your top repositories.
- **AI weekly report** — queued in the background, so the UI never blocks; watch it move from queued to written.
- **Quota aware** — GitHub reads are cached; a live rate-limit panel warns before you run out.
- **Report history** — every week saved with a snapshot of the stats it was written from, regenerable anytime.
- **Feels finished** — skeleton loading, retries, reconnect flow, error boundaries, mobile-first dark UI.

## Architecture

```mermaid
flowchart TB
    B["Browser<br/>Next.js 16 on Vercel"] -->|HTTPS + JWT| A["Express 5 API<br/>Docker on Render"]
    A -->|SQL · Prisma| DB[("Neon PostgreSQL")]
    A -->|cache-aside| R[("Upstash Redis")]
    A -->|enqueue job| Q["BullMQ weekly-reports"]
    Q --> W["Worker<br/>in-process or standalone"]
    W -->|save report| DB
    W -->|structured output| AI["Gemini API"]
    A -->|cached reads| GH["GitHub REST API"]
```

**Report flow:** API saves a weekly snapshot → upserts a `PENDING` report → enqueues a job → returns `202` → worker claims it (`PROCESSING`), calls Gemini with structured output, writes `COMPLETED` → UI polls status.

## Engineering highlights

- **Jobs are idempotent and safe to retry** — 3 attempts with exponential backoff; each attempt claims the row by `jobId`, and a stale job can never overwrite a newer report when a week is regenerated.
- **Redis cache fails open** — if Redis goes down, requests fall through to GitHub instead of breaking; short timeouts, offline queueing off, corrupt keys auto-evicted.
- **Cache and queue don't share a connection** — BullMQ needs blocking commands and `maxRetriesPerRequest: null`; the cache client needs fast failure. Separate ioredis connections keep both behaviors correct.
- **Snapshots keep reports honest** — reports are generated from a saved `ActivitySnapshot`, so a report always matches the week it describes, even days later.
- **Shipped with guardrails** — 39 tests across 6 suites; GitHub Actions runs build + tests against a Redis container and only then triggers the Render deploy.

<details>
<summary><strong>Local setup</strong></summary>

**Prerequisites:** Node.js 24+, Git, PostgreSQL 16+ and Redis 7+ (or Docker), a GitHub OAuth App, and an OpenAI-compatible API key (Gemini via Google AI Studio).

```bash
git clone https://github.com/SushilThakare/DevPulse.git
cd DevPulse
```

**Backend**

```bash
cd backend
cp .env.example .env        # fill in values from the table below
npm install
npx prisma generate
npx prisma db push          # create tables

npm run dev                 # API on http://localhost:5055
npm run worker:dev          # BullMQ worker (second terminal)
```

Set `RUN_WORKER=true` in `.env` to run the worker inside the API process instead. In your GitHub OAuth App, set the callback URL to `http://localhost:5055/api/auth/github/callback`.

**Frontend**

```bash
cd frontend
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:5055" > .env.local
npm run dev
```

Open **http://localhost:3000** and sign in with GitHub.

**Docker**

```bash
docker compose up -d --build
curl http://localhost:5055/health
```

Starts Postgres, Redis, a one-shot `prisma db push`, the API, and the worker. API is on `:5055`; Postgres on host port `5433`; Redis internal only. Set `GITHUB_CALLBACK_URL=http://localhost:5055/api/auth/github/callback` in `.env` for Docker login.

**Tests**

```bash
cd backend
npm test               # 39 tests, 6 suites
npm run test:coverage
```

Redis must be running for the cache tests; Prisma, GitHub, and the queue are mocked.

**Environment variables** — see `backend/.env.example`:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` / `DATABASE_URL_UNPOOLED` | Pooled Postgres URL / direct URL for Prisma CLI |
| `REDIS_URL` | Redis URL for cache and BullMQ |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Session token signing |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` / `GITHUB_CALLBACK_URL` | GitHub OAuth App |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` | Gemini via OpenAI-compatible API |
| `FRONTEND_URL` / `CLIENT_URL` | CORS allow-list and OAuth redirect target |
| `PORT` / `RUN_WORKER` | API port (5055) / run worker in-process |

</details>

<details>
<summary><strong>API reference</strong></summary>

JWT is sent as `Authorization: Bearer <token>`. The OAuth callback redirects to the frontend with `?token=<jwt>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | – | DB + Redis status |
| GET | `/api/auth/github` | – | Start GitHub OAuth |
| GET | `/api/auth/callback` | – | OAuth callback (alias `/github/callback`) |
| GET | `/api/auth/me` | JWT | Current user |
| GET | `/api/dashboard/stats` | JWT | Weekly GitHub stats |
| GET | `/api/dashboard/activity` | JWT | Recent activity |
| GET | `/api/dashboard/repos` | JWT | Top repositories |
| GET | `/api/dashboard/ratelimit` | JWT | Live GitHub rate limit |
| POST | `/api/reports/generate` | JWT | Queue a report (`weekNumber`, `year`) |
| GET | `/api/reports/current-week` | JWT | Queue current ISO week report |
| GET | `/api/reports/status/:reportId` | JWT | Poll report status |
| GET | `/api/reports` | JWT | List reports (`?status=`, `?limit=`) |
| GET | `/api/reports/snapshot/:weekNumber/:year` | JWT | Stored snapshot for a week |

</details>

<details>
<summary><strong>Deployment</strong></summary>

| Piece | Host | Deploy |
|---|---|---|
| Frontend | Vercel | Auto-deploy from `main` (needs `NEXT_PUBLIC_API_URL` at build time) |
| Backend (Docker) | Render | GitHub Actions calls the Render deploy hook after tests pass |
| PostgreSQL | Neon | `npx prisma db push` against the production URL |
| Redis | Upstash | TLS `rediss://` URL |

- GitHub repo secret `RENDER_DEPLOY_HOOK` holds the Render deploy hook URL.
- Production OAuth callback: `https://YOUR-RENDER-URL/api/auth/github/callback`.
- Render runs with `RUN_WORKER=true` so the background worker shares the API process on the free tier.

</details>

---

Built by [Sushil Thakare](https://github.com/SushilThakare)
