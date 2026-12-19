"use client";

import Image from "next/image";
import { RefreshIcon } from "@/components/Icons";
import { useDashboardData } from "@/hooks/useDashboardData";
import {
  formatClockTime,
  formatSyncedTime,
  getIsoWeek,
  getRateLimitLevel,
} from "@/lib/dashboard";
import { useAuthStore } from "@/store/authStore";
import { ActivityFeed } from "./ActivityFeed";
import { RateLimitBanner } from "./RateLimitBanner";
import { RateLimitPanel } from "./RateLimitPanel";
import { ReconnectBanner } from "./ReconnectBanner";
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
  const rateLimitLevel = getRateLimitLevel(resources.rateLimit.data);
  const showRateLimitBanner =
    rateLimitLevel === "low" || rateLimitLevel === "exhausted";
  const hasBanner = hasReconnectError || showRateLimitBanner;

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

      {hasReconnectError ? <ReconnectBanner className="mt-7 sm:mt-8" /> : null}

      {showRateLimitBanner ? (
        <RateLimitBanner
          rateLimit={resources.rateLimit.data}
          className={hasReconnectError ? "mt-4" : "mt-7 sm:mt-8"}
        />
      ) : null}

      <div className={hasBanner ? "mt-4" : "mt-7 sm:mt-8"}>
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
