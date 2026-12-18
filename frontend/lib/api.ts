import axios from "axios";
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

export default api;
