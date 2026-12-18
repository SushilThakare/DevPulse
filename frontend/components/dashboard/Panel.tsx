import type { ComponentType, ReactNode, SVGProps } from "react";
import { AlertIcon } from "@/components/Icons";
import type { DashboardError } from "@/lib/dashboard";

interface PanelProps {
  id: string;
  title: string;
  meta?: ReactNode;
  loading?: boolean;
  className?: string;
  children: ReactNode;
}

export function Panel({
  id,
  title,
  meta,
  loading = false,
  className,
  children,
}: PanelProps) {
  return (
    <section
      aria-labelledby={id}
      aria-busy={loading || undefined}
      className={`rounded-[14px] border border-line bg-surface ${
        className ?? ""
      }`}
    >
      <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
        <h2
          id={id}
          className="text-[15px] font-semibold tracking-[-0.01em] text-foreground"
        >
          {title}
        </h2>
        {meta ? (
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            {meta}
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function SkeletonBar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton-bar block rounded-md bg-raised ${className ?? ""}`}
    />
  );
}

interface PanelErrorBodyProps {
  error: DashboardError;
  subject: string;
  onRetry: () => void;
}

export function PanelErrorBody({
  error,
  subject,
  onRetry,
}: PanelErrorBodyProps) {
  if (error.kind === "reconnect") {
    return (
      <div className="border-t border-line px-5 py-6 sm:px-6">
        <p className="text-sm leading-relaxed text-muted">
          Unavailable until you reconnect GitHub.
        </p>
      </div>
    );
  }

  let title = `Couldn't load ${subject}`;
  let body = "GitHub didn't return this data. Try again in a moment.";

  if (error.kind === "unreachable") {
    title = "Can't reach the DevPulse API";
    body = "Check your connection, then try again.";
  } else if (error.kind === "timeout") {
    title = "GitHub took too long to answer";
    body = "Try loading this panel again in a moment.";
  }

  return (
    <div className="border-t border-line p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <AlertIcon className="mt-0.5 size-4 shrink-0 text-danger" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="mt-1 max-w-[52ch] text-sm leading-relaxed text-muted">
            {body}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-raised px-4 text-sm font-medium text-foreground transition-colors duration-150 hover:border-line-strong hover:bg-surface active:translate-y-px"
      >
        Try again
      </button>
    </div>
  );
}

interface PanelEmptyProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  body: string;
}

export function PanelEmpty({ icon: EmptyIcon, title, body }: PanelEmptyProps) {
  return (
    <div className="flex flex-col items-start gap-3 border-t border-line px-5 py-8 sm:px-6">
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-lg border border-line bg-raised text-muted"
      >
        <EmptyIcon className="size-4" />
      </span>
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="mt-1 max-w-[52ch] text-sm leading-relaxed text-muted">
          {body}
        </p>
      </div>
    </div>
  );
}
