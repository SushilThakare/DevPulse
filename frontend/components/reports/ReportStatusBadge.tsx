import {
  getReportStatusLabel,
  type ReportStatus,
} from "@/lib/reports";

const DOT_STYLES: Record<ReportStatus, string> = {
  PENDING: "bg-accent motion-safe:animate-pulse",
  PROCESSING: "bg-accent motion-safe:animate-pulse",
  COMPLETED: "bg-muted",
  FAILED: "bg-danger",
};

const TEXT_STYLES: Record<ReportStatus, string> = {
  PENDING: "text-accent",
  PROCESSING: "text-accent",
  COMPLETED: "text-muted",
  FAILED: "text-danger",
};

interface ReportStatusBadgeProps {
  status: ReportStatus | null;
  className?: string;
}

export function ReportStatusBadge({
  status,
  className = "",
}: ReportStatusBadgeProps) {
  if (!status) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted ${className}`}
      >
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full border border-line-strong"
        />
        {getReportStatusLabel(status)}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] ${TEXT_STYLES[status]} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${DOT_STYLES[status]}`}
      />
      {getReportStatusLabel(status)}
    </span>
  );
}
