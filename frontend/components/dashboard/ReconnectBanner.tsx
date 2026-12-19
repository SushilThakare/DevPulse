import { GitHubMark } from "@/components/GitHubMark";
import { AlertIcon } from "@/components/Icons";
import { API_URL } from "@/lib/api";

export function ReconnectBanner({ className = "" }: { className?: string }) {
  return (
    <section
      role="alert"
      aria-labelledby="reconnect-heading"
      className={`flex flex-col gap-4 rounded-[14px] border border-danger-border bg-danger-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 ${className}`}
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
            Reconnect GitHub to load your dashboard and reports again. Your
            DevPulse session is still active.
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
  );
}
