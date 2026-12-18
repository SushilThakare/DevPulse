import type { ReactNode } from "react";
import type { ResourceState } from "@/hooks/useDashboardData";
import { formatNumber, type DashboardStats } from "@/lib/dashboard";
import { Panel, PanelErrorBody, SkeletonBar } from "./Panel";

interface StatsReadoutProps {
  state: ResourceState<DashboardStats>;
  onRetry: () => void;
}

const CELLS: {
  key: keyof DashboardStats;
  label: string;
  caption: string;
}[] = [
  { key: "commits", label: "Commits", caption: "Last 7 days" },
  { key: "totalPRs", label: "Pull requests", caption: "Recent activity" },
  { key: "totalIssues", label: "Issues", caption: "Recent activity" },
  { key: "totalStars", label: "Stars", caption: "10 recent repos" },
  { key: "streakDays", label: "Push streak", caption: "Longest consecutive run" },
];

const HEADING_ID = "stats-heading";

function ReadoutCell({
  label,
  caption,
  children,
  className,
}: {
  label: string;
  caption: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-surface px-4 py-4 sm:py-5 xl:px-5 ${className ?? ""}`}>
      <dt className="whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted xl:text-[11px] xl:tracking-[0.12em]">
        {label}
      </dt>
      <dd className="mt-2.5">
        {children}
        <span className="mt-2 block text-xs leading-snug text-muted">
          {caption}
        </span>
      </dd>
    </div>
  );
}

export function StatsReadout({ state, onRetry }: StatsReadoutProps) {
  if (state.error) {
    return (
      <Panel id={HEADING_ID} title="GitHub readout" loading={state.loading}>
        <PanelErrorBody
          error={state.error}
          subject="your GitHub counters"
          onRetry={onRetry}
        />
      </Panel>
    );
  }

  const stats = state.data;

  return (
    <section
      aria-labelledby={HEADING_ID}
      aria-busy={state.loading || undefined}
      className="overflow-hidden rounded-[14px] border border-line bg-line"
    >
      <h2 id={HEADING_ID} className="sr-only">
        GitHub readout
      </h2>
      <dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-5">
        {CELLS.map((cell, index) => {
          const isLast = index === CELLS.length - 1;
          return (
            <ReadoutCell
              key={cell.key}
              label={cell.label}
              caption={cell.caption}
              className={isLast ? "col-span-2 lg:col-span-1" : undefined}
            >
              {stats ? (
                <span className="block font-mono text-[1.5rem] font-medium leading-none tracking-[-0.04em] text-foreground tabular-nums sm:text-[1.75rem] xl:text-[1.875rem]">
                  {formatNumber(stats[cell.key])}
                </span>
              ) : (
                <SkeletonBar className="h-8 w-20 max-w-full" />
              )}
            </ReadoutCell>
          );
        })}
      </dl>
    </section>
  );
}
