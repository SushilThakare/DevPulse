import axios from "axios";
import type {
  DashboardEvent,
  DashboardRateLimit,
  DashboardRepo,
  DashboardStats,
} from "@/lib/dashboard";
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

export default api;
