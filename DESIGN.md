---
name: DevPulse
description: GitHub-connected developer productivity dashboard
colors:
  graphite: "#0b0c0e"
  bench-surface: "#111318"
  bench-raised: "#161920"
  hairline: "#262b33"
  hairline-strong: "#363d47"
  ink: "#eceef1"
  ink-muted: "#9aa3ae"
  signal-amber: "#f2b544"
  signal-amber-hover: "#ffc85a"
  signal-ink: "#171204"
  danger: "#f87171"
  danger-surface: "#241416"
  danger-border: "#5b2a2e"
  danger-ink: "#ffdede"
typography:
  display:
    fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  body:
    fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "var(--font-geist-mono), ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.12em"
rounded:
  sm: "8px"
  md: "12px"
  lg: "14px"
  full: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.signal-amber}"
    textColor: "{colors.signal-ink}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.signal-amber-hover}"
  panel:
    backgroundColor: "{colors.bench-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
  nav-active:
    backgroundColor: "{colors.bench-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
---

# Design System: DevPulse

## Overview

**Creative North Star: "Benchlight"**

DevPulse is a dark-first developer tool built like a quiet lab bench at night: the screen is a graphite work surface marked with a fine dot matrix, hairline rules and mono readouts. Warm signal amber appears only where the product needs the eye — the single primary action, the current section, focus rings and live state dots. Nothing glows, blurs, or gradients.

The world is native to GitHub fluency without copying GitHub's chrome: Geist for the human voice, Geist Mono for counts, scopes, handles and labels, and an authored dot-matrix pulse strip as the one signature motif. Familiar web controls (real anchor buttons, standard nav, honest disabled items) are dressed in this vocabulary; the tool disappears into the task.

**Key Characteristics:**

- Near-black graphite ground with flat hairline surfaces, no decorative shadows
- One restrained accent (signal amber) used only for primary action, selection, state and focus
- Geist Mono for data, scopes, handles and labels; Geist sans for headings and body
- Authored SVG dot-matrix pulse motif, never a copy of GitHub's contribution heatmap
- Calm, precise copy: states name the problem and recovery; no fabricated metrics

## Colors

A restrained dark palette: cool graphite neutrals carrying one warm amber signal.

### Primary

- **Signal Amber** (#f2b544): primary GitHub button fill, active nav marker, focus rings, live status dots.
- **Signal Amber Hover** (#ffc85a): hover state of the primary action.
- **Signal Ink** (#171204): text and GitHub mark on amber surfaces.

### Neutral

- **Graphite** (#0b0c0e): page background.
- **Bench Surface** (#111318): flat panels and sidebar.
- **Bench Raised** (#161920): active navigation item and inset rows.
- **Hairline** (#262b33): 1px borders and dividers.
- **Hairline Strong** (#363d47): hover borders on interactive surfaces.
- **Ink** (#eceef1): primary text.
- **Ink Muted** (#9aa3ae): secondary text, descriptions and metadata.

### Semantic

- **Danger** (#f87171): error icon and error text emphasis.
- **Danger Surface** (#241416) / **Danger Border** (#5b2a2e) / **Danger Ink** (#ffdede): calm inline error panel and its high-contrast message text.

**The Single Signal Rule.** Amber is reserved for the primary action, current selection, state indicators and focus; it never fills decorative surfaces or body text.

## Typography

**Display / Body Fonts:** Geist (`var(--font-geist-sans)`), loaded via `next/font`; clean, neutral UI workhorse for headings, body and controls.
**Label / Mono Font:** Geist Mono (`var(--font-geist-mono)`), loaded via `next/font`; used for scopes, handles, status labels, metadata and uppercase tracked labels.

### Hierarchy

- **Display** (600, 2.5rem, line-height 1.1, tracking -0.03em): page H1 on login; drops to 2rem on mobile.
- **Title** (600, 1.75rem, line-height 1.2, tracking -0.02em): dashboard greeting.
- **Body** (400, 0.9375rem, line-height 1.6, max 65ch): explanatory prose and descriptions.
- **Label** (500, 0.6875rem, uppercase, tracking 0.12em, mono): scope labels, session readouts, status and nav tags.

## Layout

Max content width 1180px with 20px mobile / 32px tablet / 40px desktop gutters. Login is a two-column asymmetric grid on desktop (content column + 380px session panel), stacking into one column on mobile with the primary action above the fold. The dashboard shell uses a 248px sticky sidebar on desktop that collapses into a stacked top header, horizontal nav and full-width content on mobile. Spacing rhythm is 4 / 8 / 16 / 24 / 40px, with 64px available for section separation; headings always carry more space above than below.

The dashboard opens with an identity header (avatar, greeting, handle, current ISO week, sync status and Refresh control), then one full-width five-cell readout strip. Below it, a 12-column split at extra-large widths places the Recent activity log (8 columns) beside stacked Top repositories and GitHub API quota panels (4 columns); at smaller widths every panel stacks in that order. On mobile the readout strip wraps as 2 + 2 + 1 cells with the final cell spanning both columns.

The `/reports` desk opens with a compact page header ("Weekly reports", product-truth description, sync status and Refresh), then a full-width This week control strip. Below it, a 12-column split at large widths places the 8-column report reader visually on the right and the 4-column history ledger on the left; DOM order keeps the reader first so mobile stacks the strip, reader and numbered history in that order.

## Elevation & Depth

Flat by design: depth comes from tonal layers (Graphite → Bench Surface → Bench Raised) and 1px hairlines. No drop shadows, no glassmorphism, no glow.

## Shapes

Panels use 14px radii with a full 1px hairline border; controls use 12px radii; active nav rows and small tags use 8px; status pills are fully rounded. No one-sided accent bars on cards.

## Components

**Primary Button** — Real anchor styled as a 48px tall, 12px-radius amber plate: inline GitHub mark + "Continue with GitHub" in medium Geist, hover lightens, focus shows a 2px amber outline with offset, active nudges 1px.

**Panel** — Flat Bench Surface rectangle, 1px hairline border, 14px radius, 24px padding (20px mobile). Used for the login sequence, callback status and session card. Never nested.

**Navigation** — Sidebar/top nav rows 44px minimum height. Active item uses Bench Raised fill, Ink text and a 6px amber dot; Dashboard and Reports links mark the current section with `aria-current="page"` by pathname. Disabled future items (Activity) are non-focusable spans with `aria-disabled="true"` and a mono "Soon / Coming soon" tag — no dead links.

**Status Dot** — 6-8px filled dot (amber for active/working, muted for idle) paired with a mono status label.

**Dot-Matrix Pulse** — Authored inline SVG grid of circles with one low-contrast pulse row in signal amber; decorative (`aria-hidden`), static under reduced motion.

**Inline Error** — Danger Surface panel with Danger Border hairline, small alert SVG, plain-language message in Ink, announced via live region. Never raw error codes.

**Dashboard Readout Strip** — One flat Bench Surface panel split into five equal 1px-hairline cells (2 + 2 + 1 on mobile). Each cell pairs a tracked Geist Mono label, a tabular Geist Mono count (28–30px, medium, -0.04em), and a quiet sans caption naming the data window. Skeletons keep labels and captions in place while counts load.

**Activity Log** — Hairline-divided rows inside a Bench Surface panel: 32px Bench Raised icon tile with an authored event SVG, sentence-case Geist text with the repository in Geist Mono, and a right-aligned relative timestamp in mono with the absolute time in `title`. Shows 10 events by default; a 44px "Show all" footer control expands the rest.

**Repository Ledger** — Ranked list of five full-row external links with mono rank numbers (`01`–`05`), truncated repo name, language in mono, star count with an inline star icon, and an external-link mark. Rows are 56px minimum, highlight with Bench Raised, and carry inset focus outlines so clipping at panel corners never hides focus.

**Quota Meter** — Reads remaining / limit in Geist Mono, a 1px-hairline rounded track filled by Hairline Strong with the remaining share (Bench Raised track), and a mono footer with the reset window. Under 15% remaining, the fill and "Low quota" label switch to Signal Amber. Exposes `role="progressbar"` with `aria-valuenow`, `aria-valuemax`, and a full `aria-valuetext`.

**Reconnect Banner** — Shared full-width Danger Surface panel on `/dashboard` and `/reports` with Danger Border hairline, calm alert icon, and plain-language copy naming the rejected token; one Signal Amber "Reconnect GitHub" anchor with the GitHub mark is the only action. Affected panels fall back to a single quiet "Unavailable until you reconnect GitHub." line instead of duplicating retries, and reports suppress duplicate inline reconnect copy.

**Rate Limit Banner** — Shared `/dashboard` and `/reports` banner driven by the real GitHub quota endpoint. At 15% or less remaining it is a Bench Surface panel with hairline-strong border, raised Gauge icon tile, Signal Amber "Low quota" state chip, mono `remaining of limit`, reset window and recovery guidance (`role="status"`). At zero remaining it switches to Danger Surface with an alert icon, "GitHub API quota exhausted", reset window and failure guidance (`role="alert"`). It never disables report generation; it states the quota risk once.

**This Week Strip** — Reports primitive with report icon tile, week and year, mono status badge, one plain-language state sentence, and one action: Signal Amber "Generate report", outlined "Regenerate" for a completed report, Amber "Try again" for a failed current week, or a disabled busy control ("Checking…", "Starting…", "Queued…", "Writing…"). It owns the current ISO week even while an older report is being read.

**Report Reader** — Flat Bench Surface panel with 68ch reading measure. Completed reports show summary, a framed mono "AI-assigned score" out of 100, Highlights bullets, Next steps numbered `01`, `02`…, and a generated timestamp; empty sections are omitted rather than invented. Queued and processing states show the authored dot-matrix PulseStrip and quiet status copy with no fabricated percentages. Failed and initial-load states use calm inline error/empty bodies.

**Report History Ledger** — Hairline-divided ordered list of reports newest week first. Each 64px row is a real button with mono `W51` tile, week/year, status badge, mono score for completed reports and a selected amber dot or chevron; selected rows use Bench Raised. Selecting a week swaps the reader without changing the current-week strip.

**Dashboard & Reports Panel States** — Every panel owns loading (skeleton with `aria-busy`), empty (icon tile, direct title, one actionable sentence), and error (inline alert icon, plain-language cause and recovery, one 44px "Try again" button). A visually hidden polite live region announces load completion, report transitions (queued, writing, ready, failed) and errors; reconnect and exhausted-quota banners use `role="alert"`.

**Route Error Boundaries & 404** — `app/error.tsx`, `app/(dashboard)/error.tsx`, and `app/global-error.tsx` share one flat Bench Surface recovery panel (50ch max copy): raised danger icon tile, mono context label, plain heading, honest recovery sentence, one Signal Amber "Try again" action wired to Next's `retry()`, and an optional quiet anchor back to sign in or home. The dashboard boundary keeps the shell and navigation mounted; the global boundary renders its own dark document and imports the design tokens. Unmatched URLs use `app/not-found.tsx`: the same panel grammar with a mono "404 · Not found" label and one "Back to dashboard" link. Boundaries log to the console only and never expose stack traces, raw errors or codes.

## Do's and Don'ts

### Do:

- **Do** keep the ground near-black Graphite (#0b0c0e) and use hairline borders for separation.
- **Do** use Signal Amber (#f2b544) only for the primary action, selection, state and focus.
- **Do** set scopes, handles, timestamps and labels in Geist Mono.
- **Do** keep every interactive touch target at least 44px tall.
- **Do** write calm, specific error copy that names the recovery.
- **Do** keep loading states as skeleton bars that preserve panel labels and layout; only inline refresh controls and status dots animate.

### Don't:

- **Don't** use purple/blue linear gradients, glow, glassmorphism or colored halo shadows.
- **Don't** use emoji icons; use inline SVG marks (including the GitHub mark).
- **Don't** fake dashboard statistics, contribution heatmaps, report percentages, sparklines, or mock screenshots; every number and report field must come from the API and name its window.
- **Don't** use a centered SaaS card on a gradient or marketing hero layout.
- **Don't** introduce a light theme or surfaces outside the roadmap, such as an activity heatmap; Benchlight is dark-first.
