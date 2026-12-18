# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: developers checking their own GitHub-derived activity and weekly productivity pulse, usually at a desk during a work session. Secondary: recruiters viewing the live demo later. Explicit brief; no conflicting evidence in the repo.

## Product Purpose

DevPulse is a GitHub-connected developer productivity dashboard. It pulls a user's GitHub activity, computes weekly stats (commits, PRs, streaks), and generates an AI weekly report in the background. Success means a developer can sign in with GitHub once and trust the dashboard as an honest mirror of their week.

## Positioning

A single GitHub-connected pulse: activity, streaks, and an AI weekly report in one restrained tool, rather than a noisy gamified leaderboard or a generic analytics suite.

## Operating Context

Used in a browser on desktop or mobile. The backend API runs on http://localhost:5055 in local development; the frontend runs on http://localhost:3000. Authentication is GitHub OAuth; the app is a task tool, not a marketing site.

## Capabilities and Constraints

- Day 15-16 scope only: Next.js frontend, Zustand auth store, Axios API client, OAuth callback page, login page, auth guard + minimal app shell, dashboard placeholder.
- One login action: "Continue with GitHub" via {API}/api/auth/github. Scopes requested by the backend: read:user and repo.
- Backend redirects to http://localhost:3000/auth/callback?token=<JWT>; errors redirect to /login?error=no_code|access_denied|oauth_failed.
- GET /api/auth/me returns { success, user: { id, username, displayName, email, avatarUrl, createdAt } }.
- Dashboard data features (stats, heatmap, activity feed, streaks, reports) are Days 17-20 and explicitly out of scope for this build.
- No backend changes.

## Brand Commitments

Name: DevPulse. Voice: calm, precise, honest. No fake screenshots, no mock dashboard data, no emoji icons, no hype.

## Evidence on Hand

No product screenshots or marketing assets exist. The only real content is the backend auth contract and the user's GitHub profile returned by /api/auth/me. The live demo will later use the signed-in user's real GitHub data.

## Product Principles

- One clear action per state; never make the user guess what to do next.
- Show real data or nothing; never fabricate stats or previews.
- Calm credibility over spectacle: the tool disappears into the task.
- Errors name the problem and the recovery in plain language, never raw codes.
- Accessibility is part of the craft floor: keyboard, contrast, motion, and touch targets.

## Accessibility & Inclusion

Required: keyboard focus-visible states, aria-live for callback status and login errors, semantic landmarks, >=4.5:1 contrast, >=44px touch targets, prefers-reduced-motion respected, mobile-first responsive at 390px and desktop.
