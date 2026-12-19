import axios from "axios";

export interface DashboardStats {
  commits: number;
  totalPRs: number;
  totalIssues: number;
  totalStars: number;
  streakDays: number;
}

export interface DashboardEvent {
  id: string;
  type: string;
  repo: string | null;
  createdAt: string;
}

export interface DashboardRepo {
  name: string;
  stars: number;
  language: string | null;
  url: string;
}

export interface DashboardRateLimit {
  remaining: number;
  limit: number;
  reset: number;
}

export type ActivityIconName =
  | "commit"
  | "pullRequest"
  | "issue"
  | "comment"
  | "review"
  | "star"
  | "fork"
  | "repo"
  | "release"
  | "activity";

export type DashboardErrorKind =
  | "reconnect"
  | "unreachable"
  | "timeout"
  | "unavailable";

export interface DashboardError {
  kind: DashboardErrorKind;
}

export interface IsoWeek {
  weekNumber: number;
  year: number;
}

export type RateLimitLevel = "ok" | "low" | "exhausted";

export const LOW_QUOTA_RATIO = 0.15;

export function getRateLimitLevel(
  rateLimit: DashboardRateLimit | null | undefined
): RateLimitLevel | null {
  if (!rateLimit) return null;
  const limit = Number.isFinite(rateLimit.limit)
    ? Math.max(0, rateLimit.limit)
    : 0;
  if (limit <= 0) return null;
  const remaining = Number.isFinite(rateLimit.remaining)
    ? Math.min(Math.max(0, rateLimit.remaining), limit)
    : 0;
  if (remaining <= 0) return "exhausted";
  return remaining / limit <= LOW_QUOTA_RATIO ? "low" : "ok";
}

const ACTIVITY_META: Record<
  string,
  { verb: string; icon: ActivityIconName }
> = {
  PushEvent: { verb: "Pushed commits to", icon: "commit" },
  PullRequestEvent: {
    verb: "Pull request activity in",
    icon: "pullRequest",
  },
  PullRequestReviewEvent: {
    verb: "Reviewed a pull request in",
    icon: "review",
  },
  PullRequestReviewCommentEvent: {
    verb: "Commented on a pull request in",
    icon: "comment",
  },
  PullRequestCommentEvent: {
    verb: "Commented on a pull request in",
    icon: "comment",
  },
  IssuesEvent: { verb: "Issue activity in", icon: "issue" },
  IssueCommentEvent: { verb: "Commented on an issue in", icon: "comment" },
  CommitCommentEvent: { verb: "Commented on a commit in", icon: "comment" },
  WatchEvent: { verb: "Starred", icon: "star" },
  ForkEvent: { verb: "Forked", icon: "fork" },
  CreateEvent: {
    verb: "Created a branch, tag, or repository in",
    icon: "repo",
  },
  DeleteEvent: { verb: "Deleted a branch or tag in", icon: "repo" },
  ReleaseEvent: { verb: "Published a release in", icon: "release" },
  PublicEvent: { verb: "Made public", icon: "repo" },
  MemberEvent: { verb: "Changed collaborators in", icon: "repo" },
  GollumEvent: { verb: "Updated the wiki in", icon: "repo" },
  DiscussionEvent: { verb: "Started a discussion in", icon: "comment" },
};

const HOUR_MINUTE_FORMAT = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const ABSOLUTE_TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const NUMBER_FORMAT = new Intl.NumberFormat("en-US");

export function classifyDashboardError(error: unknown): DashboardError {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return { kind: "timeout" };
    }
    if (!error.response) return { kind: "unreachable" };
    if (error.response.status === 502) return { kind: "reconnect" };
  }
  return { kind: "unavailable" };
}

export function getActivityMeta(type: string): {
  verb: string;
  icon: ActivityIconName;
} {
  return ACTIVITY_META[type] ?? { verb: "GitHub activity in", icon: "activity" };
}

export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value);
}

export function formatRelativeTime(iso: string, now = Date.now()): string {
  const date = new Date(iso);
  const time = date.getTime();
  if (!Number.isFinite(time)) return "Unknown time";

  const diff = Math.max(0, now - time);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return "Just now";
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
  return DATE_FORMAT.format(date);
}

export function formatAbsoluteTime(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "Unknown time";
  return ABSOLUTE_TIME_FORMAT.format(date);
}

export function formatResetTime(resetSeconds: number, now = Date.now()): string {
  if (!Number.isFinite(resetSeconds) || resetSeconds <= 0) {
    return "Reset time unavailable";
  }
  const date = new Date(resetSeconds * 1000);
  const time = date.getTime();
  if (!Number.isFinite(time)) return "Reset time unavailable";

  const diff = time - now;
  if (diff <= 0) return "Resets shortly";
  if (diff < 60 * 60_000) {
    const minutes = Math.max(1, Math.ceil(diff / 60_000));
    return `Resets in ${minutes} min`;
  }
  return `Resets at ${HOUR_MINUTE_FORMAT.format(date)}`;
}

export function formatClockTime(date: Date): string {
  return HOUR_MINUTE_FORMAT.format(date);
}

export function formatSyncedTime(date: Date): string {
  return `Updated ${formatClockTime(date)}`;
}

/** Same UTC ISO week calculation the backend uses for weekly reports. */
export function getIsoWeek(date = new Date()): IsoWeek {
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const dayNumber = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNumber);

  const year = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const weekNumber = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7
  );

  return { weekNumber, year };
}
