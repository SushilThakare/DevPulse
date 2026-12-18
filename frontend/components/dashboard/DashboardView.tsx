"use client";

import Image from "next/image";
import { GitHubMark } from "@/components/GitHubMark";
import { AlertIcon, RefreshIcon } from "@/components/Icons";
import { useDashboardData } from "@/hooks/useDashboardData";
import { API_URL } from "@/lib/api";
import {
  formatClockTime,
  formatSyncedTime,
  getIsoWeek,
} from "@/lib/dashboard";
import { useAuthStore } from "@/store/authStore";
import { ActivityFeed } from "./ActivityFeed";
import { RateLimitPanel } from "./RateLimitPanel";
import { StatsReadout } from "./StatsReadout";
import { TopRepos } from "./TopRepos";

export function DashboardView() {
  const user = useAuthStore((state) => state.user);
  const { resources, syncedAt, refreshAll, retry } = useDashboardData();

  if (!user) return null;

  const week = getIsoWeek();
  const resourceList = [
    resources.stats,
    resources.activity,
    resources.repos,
    resources.rateLimit,
  ];
  const isLoading = resourceList.some((resource) => resource.loading);
  const hasErrors = resourceList.some((resource) => resource.error);
  const hasReconnectError = resourceList.some(
    (resource) => resource.error?.kind === "reconnect"
  );

  const syncLabel = isLoading
    ? syncedAt
      ? "Refreshing…"
      : "Syncing GitHub…"
    : syncedAt
      ? formatSyncedTime(syncedAt)
      : "Not synced";

  let liveMessage = "";
  if (hasReconnectError) {
    liveMessage = "";
  } else if (isLoading) {
    liveMessage = syncedAt ? "Refreshing GitHub activity." : "Loading GitHub activity.";
  } else if (hasErrors) {
    liveMessage =
      "Some dashboard data couldn't load. Each affected panel has a Try again button.";
  } else if (syncedAt) {
    liveMessage = `Dashboard updated at ${formatClockTime(syncedAt)}.`;
  }

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-[1180px] px-5 py-7 sm:px-8 md:px-10 md:py-10"
    >
      <header className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
        <div className="flex min-w-0 items-start gap-4">
          {user.avatarUrl ? (
            <Image
              src={user.avatarUrl}
              alt=""
              width={56}
              height={56}
              priority
              unoptimized
              className="size-12 shrink-0 rounded-full border border-line sm:size-14"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-12 shrink-0 items-center justify-center rounded-full border border-line bg-raised font-mono text-base text-muted sm:size-14"
            >
              {(user.displayName || user.username || "?").slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] text-foreground [overflow-wrap:anywhere] sm:text-[1.75rem]">
              Welcome back, {user.displayName}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
              <span>@{user.username}</span>
              <span aria-hidden="true" className="h-3 w-px bg-line" />
              <span>
                ISO week {week.weekNumber} · {week.year}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            {syncLabel}
          </span>
          <button
            type="button"
            onClick={refreshAll}
            disabled={isLoading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-foreground transition-colors duration-150 hover:border-line-strong hover:bg-raised active:translate-y-px disabled:cursor-wait disabled:opacity-60 disabled:active:translate-y-0"
          >
            <RefreshIcon
              className={`size-4 shrink-0 ${
                isLoading ? "motion-safe:animate-spin" : ""
              }`}
            />
            {isLoading ? (syncedAt ? "Refreshing…" : "Syncing…") : "Refresh"}
          </button>
        </div>
      </header>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveMessage}
      </div>

      {hasReconnectError ? (
        <section
          role="alert"
          aria-labelledby="reconnect-heading"
          className="mt-7 flex flex-col gap-4 rounded-[14px] border border-danger-border bg-danger-surface p-5 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
        >
          <div className="flex items-start gap-3">
            <AlertIcon className="mt-0.5 size-5 shrink-0 text-danger" />
            <div>
              <h2
                id="reconnect-heading"
                className="text-sm font-semibold text-danger-ink"
              >
                GitHub rejected the saved access token
              </h2>
              <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-danger-ink">
                Reconnect GitHub to load your dashboard again. Your DevPulse
                session is still active.
              </p>
            </div>
          </div>
          <a
            href={`${API_URL}/api/auth/github`}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2.5 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink transition-colors duration-150 hover:bg-accent-strong active:translate-y-px"
          >
            <GitHubMark className="size-4 shrink-0" />
            Reconnect GitHub
          </a>
        </section>
      ) : null}

      <div className={hasReconnectError ? "mt-4" : "mt-7 sm:mt-8"}>
        <StatsReadout state={resources.stats} onRetry={() => retry("stats")} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12 xl:items-start">
        <div className="min-w-0 xl:col-span-8">
          <ActivityFeed
            state={resources.activity}
            onRetry={() => retry("activity")}
          />
        </div>
        <div className="grid min-w-0 gap-4 xl:col-span-4">
          <TopRepos state={resources.repos} onRetry={() => retry("repos")} />
          <RateLimitPanel
            state={resources.rateLimit}
            onRetry={() => retry("rateLimit")}
          />
        </div>
      </div>
    </main>
  );
}
