import {
  AlertIcon,
  RefreshIcon,
  ReportIcon,
} from "@/components/Icons";
import { PulseStrip } from "@/components/PulseStrip";
import {
  Panel,
  PanelEmpty,
  SkeletonBar,
} from "@/components/dashboard/Panel";
import {
  formatAbsoluteTime,
  type DashboardError,
  type IsoWeek,
} from "@/lib/dashboard";
import {
  clampScore,
  formatReportWeek,
  getActionErrorCopy,
  getPollNotice,
  isReportInProgress,
  type PollPauseReason,
  type WeeklyReport,
} from "@/lib/reports";

interface ReportDetailProps {
  loading: boolean;
  report: WeeklyReport | null;
  currentWeek: IsoWeek;
  isGenerating: boolean;
  generatingSelectedWeek: boolean;
  selectedActionError: DashboardError | null;
  pollPaused: boolean;
  pollPauseReason: PollPauseReason | null;
  onRetryWeek: (weekNumber: number, year: number) => void;
}

const BUTTON_PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink transition-colors duration-150 hover:bg-accent-strong active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0";

const SECTION_HEADING =
  "font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted";

export function ReportDetail({
  loading,
  report,
  currentWeek,
  isGenerating,
  generatingSelectedWeek,
  selectedActionError,
  pollPaused,
  pollPauseReason,
  onRetryWeek,
}: ReportDetailProps) {
  if (loading) {
    return (
      <Panel
        id="report-reading-heading"
        title="Report reading"
        loading
        meta={<SkeletonBar className="h-3 w-24" />}
      >
        <div
          aria-hidden="true"
          className="border-t border-line p-5 sm:p-6"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
            <div className="min-w-0 flex-1 space-y-3">
              <SkeletonBar className="h-3 w-16" />
              <SkeletonBar className="h-4 w-full" />
              <SkeletonBar className="h-4 w-11/12" />
              <SkeletonBar className="h-4 w-3/4" />
            </div>
            <SkeletonBar className="h-[70px] w-full shrink-0 rounded-xl sm:w-[136px]" />
          </div>
          <div className="mt-7 space-y-3 border-t border-line pt-6">
            <SkeletonBar className="h-3 w-20" />
            <SkeletonBar className="h-4 w-full" />
            <SkeletonBar className="h-4 w-5/6" />
          </div>
        </div>
      </Panel>
    );
  }

  if (!report) {
    return (
      <Panel id="report-reading-heading" title="Report reading">
        <PanelEmpty
          icon={ReportIcon}
          title="No report to read yet"
          body="Generate this week's report to see an AI-written summary, highlights, and next steps."
        />
      </Panel>
    );
  }

  const sectionMeta = formatReportWeek(report.weekNumber, report.year);
  const isCurrentWeek =
    report.weekNumber === currentWeek.weekNumber &&
    report.year === currentWeek.year;
  const isActive = isReportInProgress(report.status);
  const showReaderError =
    !isCurrentWeek &&
    selectedActionError &&
    selectedActionError.kind !== "reconnect"
      ? selectedActionError
      : null;

  if (isActive) {
    const queued = report.status === "PENDING";
    return (
      <Panel
        id="report-reading-heading"
        title="Report reading"
        meta={sectionMeta}
      >
        <div className="border-t border-line p-5 sm:p-6">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-7">
            <div
              aria-hidden="true"
              className="w-full max-w-[260px] shrink-0 rounded-xl border border-line bg-raised p-3 sm:w-[220px]"
            >
              <PulseStrip className="h-auto w-full motion-safe:animate-pulse" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-accent">
                {queued ? "Queued" : "Writing"}
              </p>
              <h3 className="mt-1.5 text-base font-semibold tracking-[-0.01em] text-foreground">
                {queued
                  ? `Week ${report.weekNumber} report is queued`
                  : `Week ${report.weekNumber} report is being written`}
              </h3>
              <p className="mt-1.5 max-w-[58ch] text-sm leading-relaxed text-muted">
                {queued
                  ? "The background job starts as soon as the worker is free."
                  : "DevPulse is reading this week's GitHub snapshot and writing the summary, highlights, and next steps."}{" "}
                {pollPaused
                  ? "Polling has paused."
                  : "This view updates automatically."}
              </p>
              {pollPaused ? (
                <p className="mt-3 flex max-w-[58ch] items-start gap-2 text-xs leading-relaxed text-muted">
                  {pollPauseReason === "error" ? (
                    <AlertIcon className="mt-0.5 size-3.5 shrink-0 text-danger" />
                  ) : (
                    <RefreshIcon className="mt-0.5 size-3.5 shrink-0" />
                  )}
                  <span>{getPollNotice(pollPauseReason)}</span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </Panel>
    );
  }

  if (report.status === "FAILED") {
    return (
      <Panel
        id="report-reading-heading"
        title="Report reading"
        meta={sectionMeta}
      >
        <div className="border-t border-line p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-raised text-danger"
            >
              <AlertIcon className="size-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-base font-semibold tracking-[-0.01em] text-foreground">
                This report wasn&apos;t generated
              </h3>
              <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-muted">
                {isCurrentWeek
                  ? `The background job didn't finish, so there is no summary for ${sectionMeta}. Use Try again above to queue a new report for this week.`
                  : `The background job didn't finish, so there is no summary for ${sectionMeta}. Try again to queue a fresh report for this week.`}
              </p>
              {!isCurrentWeek ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onRetryWeek(report.weekNumber, report.year)
                    }
                    disabled={isGenerating}
                    className={`mt-4 ${BUTTON_PRIMARY}`}
                  >
                    <RefreshIcon
                      className={`size-4 shrink-0 ${
                        generatingSelectedWeek
                          ? "motion-safe:animate-spin"
                          : ""
                      }`}
                    />
                    {generatingSelectedWeek ? "Starting…" : "Try again"}
                  </button>
                  {showReaderError ? (
                    <p className="mt-3 flex max-w-[62ch] items-start gap-2 text-sm leading-relaxed text-foreground">
                      <AlertIcon className="mt-0.5 size-4 shrink-0 text-danger" />
                      <span>{getActionErrorCopy(showReaderError)}</span>
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
        </div>
      </Panel>
    );
  }

  const score = clampScore(report.score);
  const hasHighlights = report.highlights.length > 0;
  const hasSuggestions = report.suggestions.length > 0;

  return (
    <article aria-labelledby="report-reading-heading">
      <Panel
        id="report-reading-heading"
        title="Report reading"
        meta={sectionMeta}
      >
        <div className="border-t border-line p-5 sm:p-6">
          <section aria-labelledby="report-summary-heading">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
              <div className="min-w-0 flex-1">
                <h3 id="report-summary-heading" className={SECTION_HEADING}>
                  Summary
                </h3>
                <p className="mt-3 max-w-[68ch] whitespace-pre-line text-[15px] leading-[1.7] text-foreground">
                  {report.summary || "This report didn't include a summary."}
                </p>
              </div>
              <div className="shrink-0 rounded-xl border border-line bg-raised px-4 py-3 sm:min-w-[136px]">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
                  AI-assigned score
                </p>
                <p className="mt-1.5 font-mono text-[1.75rem] font-medium leading-none tracking-[-0.04em] text-foreground tabular-nums">
                  {score}
                  <span className="ml-1 text-sm font-normal tracking-normal text-muted">
                    / 100
                  </span>
                </p>
              </div>
            </div>
          </section>

          {hasHighlights ? (
            <section
              aria-labelledby="report-highlights-heading"
              className="mt-7 border-t border-line pt-6"
            >
              <h3 id="report-highlights-heading" className={SECTION_HEADING}>
                Highlights
              </h3>
              <ul className="mt-3 max-w-[68ch] space-y-3">
                {report.highlights.map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-[15px] leading-relaxed text-foreground"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-[0.62em] size-1.5 shrink-0 rounded-full bg-line-strong"
                    />
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {hasSuggestions ? (
            <section
              aria-labelledby="report-suggestions-heading"
              className="mt-7 border-t border-line pt-6"
            >
              <h3 id="report-suggestions-heading" className={SECTION_HEADING}>
                Next steps
              </h3>
              <ol className="mt-3 max-w-[68ch] space-y-3">
                {report.suggestions.map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-[15px] leading-relaxed text-foreground"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 font-mono text-xs font-medium text-muted tabular-nums"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {!hasHighlights && !hasSuggestions ? (
            <p className="mt-6 border-t border-line pt-5 text-sm leading-relaxed text-muted">
              This report came back without highlights or next steps.
            </p>
          ) : null}

          <p className="mt-7 border-t border-line pt-4 font-mono text-[11px] text-muted">
            Generated{" "}
            <time
              dateTime={report.updatedAt}
              title={formatAbsoluteTime(report.updatedAt)}
            >
              {formatAbsoluteTime(report.updatedAt)}
            </time>
          </p>
        </div>
      </Panel>
    </article>
  );
}
