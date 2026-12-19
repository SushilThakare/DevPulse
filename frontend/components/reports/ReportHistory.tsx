import {
  ChevronRightIcon,
  ReportIcon,
} from "@/components/Icons";
import {
  Panel,
  PanelEmpty,
  SkeletonBar,
} from "@/components/dashboard/Panel";
import {
  clampScore,
  type WeeklyReport,
} from "@/lib/reports";
import { ReportStatusBadge } from "./ReportStatusBadge";

interface ReportHistoryProps {
  reports: WeeklyReport[] | null;
  loading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function ReportHistory({
  reports,
  loading,
  selectedId,
  onSelect,
}: ReportHistoryProps) {
  if (loading) {
    return (
      <Panel
        id="report-history-heading"
        title="Report history"
        loading
        meta={<SkeletonBar className="h-3 w-16" />}
      >
        <div
          aria-hidden="true"
          className="divide-y divide-line border-t border-line"
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-3 px-5 py-4 sm:px-6"
            >
              <SkeletonBar className="h-9 w-11 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBar
                  className={`h-3.5 ${index % 2 === 0 ? "w-1/2" : "w-2/3"}`}
                />
                <SkeletonBar className="h-2.5 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </Panel>
    );
  }

  if (!reports || reports.length === 0) {
    return (
      <Panel id="report-history-heading" title="Report history">
        <PanelEmpty
          icon={ReportIcon}
          title="No reports yet"
          body="Generate this week's report and it will appear here. Each week keeps one report."
        />
      </Panel>
    );
  }

  const meta = (
    <span>
      {reports.length} {reports.length === 1 ? "report" : "reports"}
    </span>
  );

  return (
    <Panel id="report-history-heading" title="Report history" meta={meta}>
      <ol className="overflow-hidden rounded-b-[13px] border-t border-line">
        {reports.map((report) => {
          const selected = report.id === selectedId;
          return (
            <li
              key={report.id}
              className="border-b border-line last:border-b-0"
            >
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(report.id)}
                className={`group flex min-h-[64px] w-full items-center gap-3 px-5 py-3 text-left transition-colors duration-150 focus-visible:[outline-offset:-3px] sm:px-6 ${
                  selected ? "bg-raised" : "hover:bg-raised"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-11 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-medium tabular-nums ${
                    selected
                      ? "border-accent/50 bg-surface text-accent"
                      : "border-line bg-raised text-muted"
                  }`}
                >
                  W{String(report.weekNumber).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-sm font-medium text-foreground">
                      Week {report.weekNumber}
                    </span>
                    <span className="font-mono text-[11px] text-muted">
                      {report.year}
                    </span>
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <ReportStatusBadge status={report.status} />
                    {report.status === "COMPLETED" ? (
                      <span className="font-mono text-[10px] text-muted tabular-nums">
                        <span aria-hidden="true">· </span>
                        {clampScore(report.score)}/100
                        <span className="sr-only"> AI-assigned score</span>
                      </span>
                    ) : null}
                  </span>
                </span>
                {selected ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full bg-accent"
                    />
                    <span className="sr-only">Selected report</span>
                  </>
                ) : (
                  <ChevronRightIcon
                    className="size-4 shrink-0 text-muted transition-colors duration-150 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
