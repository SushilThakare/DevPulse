import type { ResourceState } from "@/hooks/useDashboardData";
import {
  formatNumber,
  formatResetTime,
  type DashboardRateLimit,
} from "@/lib/dashboard";
import { Panel, PanelErrorBody, SkeletonBar } from "./Panel";

interface RateLimitPanelProps {
  state: ResourceState<DashboardRateLimit>;
  onRetry: () => void;
}

const LOW_QUOTA_RATIO = 0.15;

export function RateLimitPanel({ state, onRetry }: RateLimitPanelProps) {
  const rate = state.data;
  const isLoading = state.loading && !rate;

  if (state.error) {
    return (
      <Panel
        id="quota-heading"
        title="GitHub API quota"
        loading={state.loading}
      >
        <PanelErrorBody
          error={state.error}
          subject="your GitHub API quota"
          onRetry={onRetry}
        />
      </Panel>
    );
  }

  if (isLoading || !rate) {
    return (
      <Panel
        id="quota-heading"
        title="GitHub API quota"
        loading
        meta={<SkeletonBar className="h-3 w-10" />}
      >
        <div aria-hidden="true" className="border-t border-line p-5 sm:p-6">
          <SkeletonBar className="h-8 w-32" />
          <SkeletonBar className="mt-3 h-3 w-44 max-w-full" />
          <SkeletonBar className="mt-4 h-2.5 w-full rounded-full" />
          <div className="mt-3 flex justify-between gap-4">
            <SkeletonBar className="h-3 w-24" />
            <SkeletonBar className="h-3 w-20" />
          </div>
        </div>
      </Panel>
    );
  }

  const limit = Math.max(0, rate.limit);
  const remaining = Math.min(Math.max(0, rate.remaining), limit);
  const percent = limit > 0 ? Math.round((remaining / limit) * 100) : 0;
  const isLow = limit > 0 && remaining / limit <= LOW_QUOTA_RATIO;
  const resetLabel = formatResetTime(rate.reset);

  return (
    <Panel
      id="quota-heading"
      title="GitHub API quota"
      loading={state.loading}
      meta={
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-accent"
          />
          Live
        </span>
      }
    >
      <div className="border-t border-line p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-mono text-[1.5rem] font-medium leading-none tracking-[-0.04em] text-foreground tabular-nums sm:text-[1.75rem]">
            {formatNumber(remaining)}
            <span className="ml-1.5 text-sm font-normal tracking-normal text-muted">
              / {formatNumber(limit)}
            </span>
          </p>
          <p className="shrink-0 font-mono text-xs text-muted tabular-nums">
            {percent}% left
          </p>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          GitHub API requests remaining this hour
        </p>

        <div
          role="progressbar"
          aria-label="GitHub API requests remaining this hour"
          aria-valuemin={0}
          aria-valuemax={limit > 0 ? limit : 1}
          aria-valuenow={remaining}
          aria-valuetext={`${formatNumber(remaining)} of ${formatNumber(
            limit
          )} GitHub API requests remaining. ${resetLabel}.`}
          className="mt-4 h-2.5 overflow-hidden rounded-full border border-line bg-raised"
        >
          <div
            className={`h-full rounded-full ${
              isLow ? "bg-accent" : "bg-line-strong"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[11px] text-muted">
          {isLow ? (
            <span className="inline-flex items-center gap-1.5 font-medium uppercase tracking-[0.08em] text-accent">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-accent"
              />
              Low quota
            </span>
          ) : (
            <span className="uppercase tracking-[0.08em]">Hourly window</span>
          )}
          <span>{resetLabel}</span>
        </div>
      </div>
    </Panel>
  );
}
