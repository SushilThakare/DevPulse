# DevPulse frontend

Next.js (App Router) frontend for the DevPulse GitHub-connected developer
productivity dashboard.

## Run locally

```bash
cp .env.local.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:5055
npm install
npm run dev                        # http://localhost:3000
```

The backend must be running on `http://localhost:5055`.

## Routes

- `/` — redirects to `/dashboard` or `/login` once auth state hydrates.
- `/login` — single "Continue with GitHub" action plus scope disclosure.
- `/auth/callback` — receives the backend OAuth redirect, strips `?token=`,
  calls `GET /api/auth/me`, stores the session, then opens `/dashboard`.
- `/dashboard` — protected GitHub readout: weekly stats, recent activity,
  top repositories, and API quota with loading, empty, error, and reconnect states.
- `/reports` — protected weekly report workspace: current ISO week Generate /
  Regenerate control, queued/writing status polling, completed report reader
  (summary, highlights, numbered next steps, AI-assigned score), and report
  history switching. Shares the reconnect and low/exhausted quota banners with
  the dashboard; polling pauses after a bounded wait or repeated failures and
  resumes when you refresh.

## Scripts

```bash
npx tsc --noEmit
npm run lint
npm run build
```
