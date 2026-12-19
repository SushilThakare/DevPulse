import axios from "axios";
import type {
  DashboardEvent,
  DashboardRateLimit,
  DashboardRepo,
  DashboardStats,
} from "@/lib/dashboard";
import {
  isReportStatus,
  type GenerateReportResult,
  type WeeklyReport,
} from "@/lib/reports";
import { useAuthStore, type User } from "@/store/authStore";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5055";

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      useAuthStore.getState().logout();

      if (typeof window !== "undefined") {
        const path = window.location.pathname;
        // Don't redirect from the pages that handle auth failures themselves;
        // this prevents redirect loops.
        if (path !== "/login" && path !== "/auth/callback") {
          window.location.replace("/login?error=session_expired");
        }
      }
    }
    return Promise.reject(error);
  }
);

export async function fetchCurrentUser(): Promise<User> {
  const response = await api.get<{ success: boolean; user: User }>("/api/auth/me");
  if (!response.data?.success || !response.data.user) {
    throw new Error("Failed to load current user");
  }
  return response.data.user;
}

export async function fetchDashboardStats(
  signal?: AbortSignal
): Promise<DashboardStats> {
  const response = await api.get<{ success: boolean; stats: DashboardStats }>(
    "/api/dashboard/stats",
    { signal, timeout: 20_000 }
  );
  if (!response.data?.success || !response.data.stats) {
    throw new Error("Failed to load dashboard stats");
  }
  return response.data.stats;
}

export async function fetchDashboardActivity(
  signal?: AbortSignal
): Promise<DashboardEvent[]> {
  const response = await api.get<{
    success: boolean;
    events: DashboardEvent[];
  }>("/api/dashboard/activity", { signal, timeout: 20_000 });
  if (!response.data?.success || !Array.isArray(response.data.events)) {
    throw new Error("Failed to load recent activity");
  }
  return response.data.events;
}

export async function fetchDashboardRepos(
  signal?: AbortSignal
): Promise<DashboardRepo[]> {
  const response = await api.get<{ success: boolean; repos: DashboardRepo[] }>(
    "/api/dashboard/repos",
    { signal, timeout: 20_000 }
  );
  if (!response.data?.success || !Array.isArray(response.data.repos)) {
    throw new Error("Failed to load top repositories");
  }
  return response.data.repos;
}

export async function fetchDashboardRateLimit(
  signal?: AbortSignal
): Promise<DashboardRateLimit> {
  const response = await api.get<{
    success: boolean;
    rateLimit: DashboardRateLimit;
  }>("/api/dashboard/ratelimit", { signal, timeout: 20_000 });
  if (!response.data?.success || !response.data.rateLimit) {
    throw new Error("Failed to load GitHub rate limit");
  }
  return response.data.rateLimit;
}

export async function fetchReports(
  signal?: AbortSignal
): Promise<WeeklyReport[]> {
  const response = await api.get<{
    success: boolean;
    count: number;
    reports: WeeklyReport[];
  }>("/api/reports", { params: { limit: 50 }, signal, timeout: 20_000 });
  if (!response.data?.success || !Array.isArray(response.data.reports)) {
    throw new Error("Failed to load reports");
  }
  return response.data.reports;
}

export async function fetchReportStatus(
  reportId: string,
  signal?: AbortSignal
): Promise<WeeklyReport> {
  const response = await api.get<{
    success: boolean;
    report: WeeklyReport;
  }>(`/api/reports/status/${encodeURIComponent(reportId)}`, {
    signal,
    timeout: 20_000,
  });
  if (!response.data?.success || !response.data.report) {
    throw new Error("Failed to load report status");
  }
  return response.data.report;
}

export async function requestReportGeneration(
  weekNumber: number,
  year: number,
  signal?: AbortSignal
): Promise<GenerateReportResult> {
  const response = await api.post<{
    success: boolean;
    reportId?: string;
    jobId?: string | null;
    status?: string;
    error?: string;
  }>("/api/reports/generate", { weekNumber, year }, {
    signal,
    timeout: 30_000,
    validateStatus: (status) =>
      (status >= 200 && status < 300) || status === 409,
  });

  const body = response.data;
  const status = isReportStatus(body?.status)
    ? body.status
    : response.status === 202
      ? "PENDING"
      : null;

  if (!body || !body.reportId || !status) {
    throw new Error("Failed to queue report");
  }

  if (response.status === 409) {
    return { kind: "existing", reportId: body.reportId, status };
  }

  if (!body.success) {
    throw new Error(body.error || "Failed to queue report");
  }

  return {
    kind: "queued",
    reportId: body.reportId,
    status,
    jobId: body.jobId ?? null,
    weekNumber,
    year,
  };
}

export default api;
