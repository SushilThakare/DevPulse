import type { ReactNode } from "react";
import {
  AlertIcon,
  RefreshIcon,
  ReportIcon,
} from "@/components/Icons";
import type { DashboardError, IsoWeek } from "@/lib/dashboard";
import {
  getActionErrorCopy,
  getPollNotice,
  getReportStatusSentence,
  isReportInProgress,
  type PollPauseReason,
  type WeeklyReport,
} from "@/lib/reports";
import { ReportStatusBadge } from "./ReportStatusBadge";

interface WeekControlProps {
  week: IsoWeek;
  phase: "loading" | "unavailable" | "ready";
  report: WeeklyReport | null;
  generating: boolean;
  generatingThisWeek: boolean;
  actionError: DashboardError | null;
  pollPaused: boolean;
  pollPauseReason: PollPauseReason | null;
  showPollNotice: boolean;
  onGenerate: () => void;
}

const BUTTON_BASE =
  "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0 sm:w-auto";
const PRIMARY = `${BUTTON_BASE} bg-accent text-accent-ink hover:bg-accent-strong`;
const SECONDARY = `${BUTTON_BASE} border border-line bg-surface text-foreground hover:border-line-strong hover:bg-raised`;
const BUSY = `${BUTTON_BASE} border border-line bg-raised text-muted`;

export function WeekControl({
  week,
  phase,
  report,
  generating,
  generatingThisWeek,
  actionError,
  pollPaused,
  pollPauseReason,
  showPollNotice,
  onGenerate,
}: WeekControlProps) {
  const status = report?.status ?? null;
  const active = status ? isReportInProgress(status) : false;
  const showActionError = actionError && actionError.kind !== "reconnect";

  let button: ReactNode = null;
  if (phase === "loading") {
    button = (
      <button type="button" disabled className={BUSY}>
        <RefreshIcon className="size-4 shrink-0 motion-safe:animate-spin" />
        Checking…
      </button>
    );
  } else if (phase === "ready") {
    if (generatingThisWeek) {
      button = (
        <button type="button" disabled className={BUSY}>
          <RefreshIcon className="size-4 shrink-0 motion-safe:animate-spin" />
          Starting…
        </button>
      );
    } else if (status === "PENDING" || status === "PROCESSING") {
      button = (
        <button type="button" disabled className={BUSY}>
          <RefreshIcon className="size-4 shrink-0 motion-safe:animate-spin" />
          {status === "PENDING" ? "Queued…" : "Writing…"}
        </button>
      );
    } else if (status === "COMPLETED") {
      button = (
        <button
          type="button"
          onClick={onGenerate}
          disabled={generating}
          className={SECONDARY}
        >
          <RefreshIcon className="size-4 shrink-0" />
          Regenerate
        </button>
      );
    } else if (status === "FAILED") {
      button = (
        <button
          type="button"
          onClick={onGenerate}
          disabled={generating}
          className={PRIMARY}
        >
          <RefreshIcon className="size-4 shrink-0" />
          Try again
        </button>
      );
    } else {
      button = (
        <button
          type="button"
          onClick={onGenerate}
          disabled={generating}
          className={PRIMARY}
        >
          <ReportIcon className="size-4 shrink-0" />
          Generate report
        </button>
      );
    }
  }

  const showInlineError = Boolean(showActionError && actionError);
  const showInlinePoll =
    phase === "ready" && active && pollPaused && showPollNotice;

  return (
    <section
      aria-labelledby="this-week-heading"
      aria-busy={phase === "loading" || generatingThisWeek || undefined}
      className="rounded-[14px] border border-line bg-surface"
    >
      <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div className="flex min-w-0 items-start gap-4">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-raised text-muted"
          >
            <ReportIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h2
                id="this-week-heading"
                aria-label={`This week: Week ${week.weekNumber}, ${week.year}`}
                className="text-[1.125rem] font-semibold leading-tight tracking-[-0.01em] text-foreground"
              >
                Week {week.weekNumber}{" "}
                <span aria-hidden="true" className="text-muted">
                  ·
                </span>{" "}
                {week.year}
              </h2>
              {phase === "loading" ? (
                <span
                  aria-hidden="true"
                  className="skeleton-bar block h-3 w-20 rounded-md bg-raised"
                />
              ) : phase === "ready" ? (
                <ReportStatusBadge status={status} />
              ) : null}
            </div>

            {phase === "loading" ? (
              <>
                <div aria-hidden="true" className="mt-2.5 space-y-2">
                  <span className="skeleton-bar block h-3.5 w-full max-w-[420px] rounded-md bg-raised" />
                  <span className="skeleton-bar block h-3.5 w-2/3 max-w-[280px] rounded-md bg-raised" />
                </div>
                <p className="sr-only">Checking this week&apos;s report…</p>
              </>
            ) : phase === "unavailable" ? (
              <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-muted">
                This week&apos;s report status is unavailable right now. Try
                loading reports again below.
              </p>
            ) : (
              <>
                <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-muted">
                  {getReportStatusSentence(status)}
                </p>
                {showInlineError && actionError ? (
                  <p className="mt-2.5 flex max-w-[62ch] items-start gap-2 text-sm leading-relaxed text-foreground">
                    <AlertIcon className="mt-0.5 size-4 shrink-0 text-danger" />
                    <span>{getActionErrorCopy(actionError)}</span>
                  </p>
                ) : null}
                {showInlinePoll ? (
                  <p className="mt-2.5 flex max-w-[62ch] items-start gap-2 text-xs leading-relaxed text-muted">
                    {pollPauseReason === "error" ? (
                      <AlertIcon className="mt-0.5 size-3.5 shrink-0 text-danger" />
                    ) : (
                      <RefreshIcon className="mt-0.5 size-3.5 shrink-0" />
                    )}
                    <span>{getPollNotice(pollPauseReason)}</span>
                  </p>
                ) : null}
              </>
            )}
          </div>
        </div>

        {button ? <div className="shrink-0">{button}</div> : null}
      </div>
    </section>
  );
}
