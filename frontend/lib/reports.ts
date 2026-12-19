import type { DashboardError } from "@/lib/dashboard";

export type ReportStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface ReportSnapshot {
  commits: number;
  totalPRs: number;
  totalIssues: number;
  totalStars: number;
  streakDays: number;
  topLanguage: string | null;
  activeRepos: number;
}

export interface WeeklyReport {
  id: string;
  weekNumber: number;
  year: number;
  summary: string;
  highlights: string[];
  suggestions: string[];
  score: number;
  status: ReportStatus;
  jobId: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GenerateReportResponse {
  success: true;
  reportId: string;
  jobId: string | null;
  status: ReportStatus;
  weekNumber: number;
  year: number;
  snapshot: ReportSnapshot;
}

export type GenerateReportResult =
  | {
      kind: "queued";
      reportId: string;
      status: ReportStatus;
      jobId: string | null;
      weekNumber: number;
      year: number;
    }
  | {
      kind: "existing";
      reportId: string;
      status: ReportStatus;
    };

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  PENDING: "Queued",
  PROCESSING: "Writing",
  COMPLETED: "Completed",
  FAILED: "Failed",
};

export function isReportStatus(value: unknown): value is ReportStatus {
  return (
    value === "PENDING" ||
    value === "PROCESSING" ||
    value === "COMPLETED" ||
    value === "FAILED"
  );
}

export function isReportInProgress(status: ReportStatus): boolean {
  return status === "PENDING" || status === "PROCESSING";
}

export function getReportStatusLabel(status: ReportStatus | null): string {
  return status ? REPORT_STATUS_LABELS[status] : "Not generated";
}

export function getReportStatusSentence(status: ReportStatus | null): string {
  switch (status) {
    case "PENDING":
      return "The report is waiting in the background queue. This page updates when it starts.";
    case "PROCESSING":
      return "The report is being written in the background from this week's GitHub snapshot.";
    case "COMPLETED":
      return "This week's report is ready to read. Regenerating replaces it with a fresh reading.";
    case "FAILED":
      return "The last attempt didn't finish. Try again to queue a new report for this week.";
    default:
      return "No report exists for this week yet. Generate one from your GitHub activity.";
  }
}

/** Newest ISO week first, matching the backend list order. */
export function sortReportsNewest(reports: WeeklyReport[]): WeeklyReport[] {
  return [...reports].sort((a, b) => {
    if (a.year !== b.year) return b.year - a.year;
    if (a.weekNumber !== b.weekNumber) return b.weekNumber - a.weekNumber;
    return (
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  });
}

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.min(100, Math.max(0, Math.round(score)));
}

export function formatReportWeek(weekNumber: number, year: number): string {
  return `Week ${weekNumber} · ${year}`;
}

export type PollPauseReason = "timeout" | "error";

export function getPollNotice(reason: PollPauseReason | null): string {
  return reason === "error"
    ? "Couldn't check progress. Check your connection, then refresh."
    : "Still working in the background. Polling paused; refresh to check again.";
}

export function getActionErrorCopy(error: DashboardError): string {
  if (error.kind === "unreachable") {
    return "Can't reach the DevPulse API. Check your connection, then try again.";
  }
  if (error.kind === "timeout") {
    return "The request timed out. Try again in a moment.";
  }
  if (error.kind === "reconnect") {
    return "GitHub rejected the saved access token. Reconnect GitHub to continue.";
  }
  return "Couldn't start report generation. Try again in a moment.";
}
