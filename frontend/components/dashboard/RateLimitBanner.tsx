import { AlertIcon, GaugeIcon } from "@/components/Icons";
import {
  formatNumber,
  formatResetTime,
  getRateLimitLevel,
  type DashboardRateLimit,
} from "@/lib/dashboard";

interface RateLimitBannerProps {
  rateLimit: DashboardRateLimit | null;
  className?: string;
}

export function RateLimitBanner({
  rateLimit,
  className = "",
}: RateLimitBannerProps) {
  const level = getRateLimitLevel(rateLimit);
  if (!rateLimit || !level || level === "ok") return null;

  const limit = Math.max(0, rateLimit.limit);
  const remaining = Math.min(Math.max(0, rateLimit.remaining), limit);
  const resetLabel = formatResetTime(rateLimit.reset);
  const exhausted = level === "exhausted";

  if (exhausted) {
    return (
      <section
        role="alert"
        aria-labelledby="rate-limit-banner-heading"
        className={`flex items-start gap-3 rounded-[14px] border border-danger-border bg-danger-surface p-5 sm:px-6 ${className}`}
      >
        <AlertIcon className="mt-0.5 size-5 shrink-0 text-danger" />
        <div className="min-w-0">
          <h2
            id="rate-limit-banner-heading"
            className="text-sm font-semibold text-danger-ink"
          >
            GitHub API quota exhausted
          </h2>
          <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-danger-ink">
            No GitHub API requests left this hour.{" "}
            <span className="font-mono">{resetLabel}</span>. Refresh and report
            generation will fail until the quota resets.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      role="status"
      aria-labelledby="rate-limit-banner-heading"
      className={`flex items-start gap-3 rounded-[14px] border border-line-strong bg-surface p-5 sm:px-6 ${className}`}
    >
      <span
        aria-hidden="true"
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-raised text-accent"
      >
        <GaugeIcon className="size-4" />
      </span>
      <div className="min-w-0">
        <h2
          id="rate-limit-banner-heading"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-foreground"
        >
          GitHub API quota low
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-accent">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-accent"
            />
            Low quota
          </span>
        </h2>
        <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-muted">
          <span className="font-mono text-foreground tabular-nums">
            {formatNumber(remaining)} of {formatNumber(limit)}
          </span>{" "}
          GitHub API requests left this hour.{" "}
          <span className="font-mono">{resetLabel}</span>. Refresh and report
          generation still work, but may fail if the quota runs out first.
        </p>
      </div>
    </section>
  );
}
