"use client";

import {
  AlertIcon,
  RefreshIcon,
} from "@/components/Icons";
import { RateLimitBanner } from "@/components/dashboard/RateLimitBanner";
import { ReconnectBanner } from "@/components/dashboard/ReconnectBanner";
import { useReportsData } from "@/hooks/useReportsData";
import {
  formatSyncedTime,
  getRateLimitLevel,
  type DashboardError,
} from "@/lib/dashboard";
import { isReportInProgress } from "@/lib/reports";
import { ReportDetail } from "./ReportDetail";
import { ReportHistory } from "./ReportHistory";
import { WeekControl } from "./WeekControl";

function getLoadErrorCopy(error: DashboardError): {
  title: string;
  body: string;
} {
  if (error.kind === "reconnect") {
    return {
      title: "Reports need a fresh GitHub connection",
      body: "The saved access token was rejected, so your report history can't load yet. Use Reconnect GitHub above to continue.",
    };
  }
  if (error.kind === "unreachable") {
    return {
      title: "Can't reach the DevPulse API",
      body: "Check your connection, then try again.",
    };
  }
  if (error.kind === "timeout") {
    return {
      title: "Loading reports took too long",
      body: "Try again in a moment.",
    };
  }
  return {
    title: "Couldn't load your reports",
    body: "Something went wrong while loading reports. Try again in a moment.",
  };
}

function RetryButton({
  onClick,
  busy,
}: {
  onClick: () => void;
  busy: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-line bg-raised px-4 text-sm font-medium text-foreground transition-colors duration-150 hover:border-line-strong hover:bg-surface active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
    >
      <RefreshIcon
        className={`size-4 shrink-0 ${busy ? "motion-safe:animate-spin" : ""}`}
      />
      Try again
    </button>
  );
}

export function ReportsView() {
  const {
    currentWeek,
    reports,
    listError,
    listLoading,
    rateLimit,
    rateLimitError,
    rateLimitLoading,
    syncedAt,
    selectedId,
    selectedReport,
    currentReport,
    generatingWeek,
    isGenerating,
    actionFailure,
    currentActionError,
    pollPaused,
    pollPauseReason,
    announcement,
    selectReport,
    refreshAll,
    generateForWeek,
  } = useReportsData();

  const isRefreshing = listLoading || rateLimitLoading;
  const hasReconnectError =
    listError?.kind === "reconnect" ||
    rateLimitError?.kind === "reconnect" ||
    actionFailure?.error.kind === "reconnect";

  const rateLimitLevel = getRateLimitLevel(rateLimit);
  const showRateLimitBanner =
    rateLimitLevel === "low" || rateLimitLevel === "exhausted";

  const reportsLoaded = reports !== null;
  const showLoadError = !reportsLoaded && !listLoading && listError !== null;
  const showRefreshError = reportsLoaded && listError !== null && !hasReconnectError;
  const phase: "loading" | "unavailable" | "ready" = reportsLoaded
    ? "ready"
    : listError
      ? "unavailable"
      : "loading";

  const syncLabel = isRefreshing
    ? syncedAt
      ? "Refreshing…"
      : "Syncing reports…"
    : listError
      ? "Refresh failed"
      : syncedAt
        ? formatSyncedTime(syncedAt)
        : "Not synced";

  const generatingCurrentWeek =
    generatingWeek !== null &&
    generatingWeek.weekNumber === currentWeek.weekNumber &&
    generatingWeek.year === currentWeek.year;

  const selectedActionError =
    actionFailure &&
    selectedReport &&
    actionFailure.week.weekNumber === selectedReport.weekNumber &&
    actionFailure.week.year === selectedReport.year
      ? actionFailure.error
      : null;

  const generatingSelectedWeek =
    generatingWeek !== null &&
    selectedReport !== null &&
    generatingWeek.weekNumber === selectedReport.weekNumber &&
    generatingWeek.year === selectedReport.year;

  const currentActive = currentReport
    ? isReportInProgress(currentReport.status)
    : false;
  const showCurrentPollNotice =
    pollPaused &&
    currentActive &&
    selectedReport?.id !== currentReport?.id;

  const handleGenerateCurrent = () => {
    void generateForWeek(currentWeek.weekNumber, currentWeek.year);
  };
  const handleRetryWeek = (weekNumber: number, year: number) => {
    void generateForWeek(weekNumber, year);
  };

  const loadErrorCopy = listError ? getLoadErrorCopy(listError) : null;

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-[1180px] px-5 py-7 sm:px-8 md:px-10 md:py-10"
    >
      <header className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
        <div className="min-w-0">
          <h1 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[1.75rem]">
            Weekly reports
          </h1>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-muted">
            AI-written readings of your GitHub week, generated in the background
            from a weekly activity snapshot.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            {syncLabel}
          </span>
          <button
            type="button"
            onClick={refreshAll}
            disabled={isRefreshing || isGenerating}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-foreground transition-colors duration-150 hover:border-line-strong hover:bg-raised active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
          >
            <RefreshIcon
              className={`size-4 shrink-0 ${
                isRefreshing ? "motion-safe:animate-spin" : ""
              }`}
            />
            {isRefreshing ? (syncedAt ? "Refreshing…" : "Syncing…") : "Refresh"}
          </button>
        </div>
      </header>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>

      <div className="mt-7 flex flex-col gap-4 sm:mt-8">
        {hasReconnectError ? <ReconnectBanner /> : null}

        {showRateLimitBanner ? <RateLimitBanner rateLimit={rateLimit} /> : null}

        {showRefreshError && listError ? (
          <section
            aria-labelledby="refresh-error-heading"
            className="flex flex-col gap-3 rounded-[14px] border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5"
          >
            <div className="flex items-start gap-2.5">
              <AlertIcon className="mt-0.5 size-4 shrink-0 text-danger" />
              <div>
                <h2
                  id="refresh-error-heading"
                  className="text-sm font-medium text-foreground"
                >
                  Couldn&apos;t refresh reports
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Showing the last loaded list. Check your connection, then try
                  again.
                </p>
              </div>
            </div>
            <RetryButton onClick={refreshAll} busy={isRefreshing} />
          </section>
        ) : null}

        <WeekControl
          week={currentWeek}
          phase={phase}
          report={currentReport}
          generating={isGenerating}
          generatingThisWeek={generatingCurrentWeek}
          actionError={currentActionError}
          pollPaused={pollPaused}
          pollPauseReason={pollPauseReason}
          showPollNotice={showCurrentPollNotice}
          onGenerate={handleGenerateCurrent}
        />

        {showLoadError && listError && loadErrorCopy ? (
          <section
            aria-labelledby="reports-load-error-heading"
            className="rounded-[14px] border border-line bg-surface"
          >
            <div className="p-5 sm:p-6">
              <div className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-raised text-danger"
                >
                  <AlertIcon className="size-4" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="reports-load-error-heading"
                    className="text-base font-semibold tracking-[-0.01em] text-foreground"
                  >
                    {loadErrorCopy.title}
                  </h2>
                  <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-muted">
                    {loadErrorCopy.body}
                  </p>
                </div>
              </div>
              {listError.kind !== "reconnect" ? (
                <div className="mt-4">
                  <RetryButton onClick={refreshAll} busy={isRefreshing} />
                </div>
              ) : null}
            </div>
          </section>
        ) : (
          <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:order-2 lg:col-span-8">
              <ReportDetail
                loading={!reportsLoaded && listLoading}
                report={selectedReport}
                currentWeek={currentWeek}
                isGenerating={isGenerating}
                generatingSelectedWeek={generatingSelectedWeek}
                selectedActionError={selectedActionError}
                pollPaused={pollPaused}
                pollPauseReason={pollPauseReason}
                onRetryWeek={handleRetryWeek}
              />
            </div>
            <div className="min-w-0 lg:order-1 lg:col-span-4">
              <ReportHistory
                reports={reports}
                loading={!reportsLoaded && listLoading}
                selectedId={selectedId}
                onSelect={selectReport}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
