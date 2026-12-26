"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { BrandMark } from "@/components/BrandMark";
import { PulseStrip } from "@/components/PulseStrip";
import { fetchCurrentUser } from "@/lib/api";
import { useAuthStore, type User } from "@/store/authStore";

// Minimal interim session user while /api/auth/me is in flight; replaced by
// the verified GitHub profile before the dashboard opens.
const PENDING_USER: User = {
  id: "",
  username: "",
  displayName: "",
  email: null,
  avatarUrl: "",
  createdAt: "",
};

function CallbackStatus() {
  return (
    <main className="relative isolate min-h-dvh overflow-hidden">
      <div
        aria-hidden="true"
        className="dot-backdrop pointer-events-none absolute inset-0"
      />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-[1180px] flex-col px-5 py-5 sm:px-8 sm:py-7">
        <header className="flex items-center justify-between">
          <BrandMark />
        </header>

        <div className="flex flex-1 items-center justify-center py-10">
          <section
            aria-labelledby="callback-heading"
            className="w-full max-w-[460px] rounded-[14px] border border-line bg-surface p-5 sm:p-7"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                Session
              </span>
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-accent"
                />
                Verifying
              </span>
            </div>

            <PulseStrip className="mt-5 h-auto w-full" />

            <div
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className="mt-6"
            >
              <h1
                id="callback-heading"
                className="text-xl font-semibold tracking-[-0.02em] text-foreground"
              >
                Connecting your GitHub account…
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                We&apos;re verifying your session and loading your profile.
                You&apos;ll be taken to your dashboard automatically.
              </p>
            </div>

            <div
              aria-hidden="true"
              className="mt-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted"
            >
              <span className="flex items-center gap-1.5">
                <span className="loading-dot size-1.5 rounded-full bg-accent" />
                <span className="loading-dot size-1.5 rounded-full bg-accent" />
                <span className="loading-dot size-1.5 rounded-full bg-accent" />
              </span>
              <span>Checking your session</span>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <p className="text-xs leading-relaxed text-muted">
                Taking longer than expected?
              </p>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-4 text-sm text-foreground transition-colors duration-150 hover:border-line-strong hover:bg-raised"
              >
                Return to sign in
              </Link>
            </div>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <span>DevPulse</span>
          <span>Developer productivity dashboard</span>
        </footer>
      </div>
    </main>
  );
}

function AuthCallbackClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const handled = useRef(false);
  const login = useAuthStore((state) => state.login);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const token = searchParams.get("token");

    // Strip the token from the address bar and history immediately.
    if (token) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname
      );
    }

    if (!token) {
      router.replace("/login?error=no_token");
      return;
    }

    login(token, PENDING_USER);

    void (async () => {
      try {
        const user = await fetchCurrentUser();
        setUser(user);
        router.replace("/dashboard");
      } catch {
        logout();
        router.replace("/login?error=session_expired");
      }
    })();
  }, [login, logout, router, searchParams, setUser]);

  return <CallbackStatus />;
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<CallbackStatus />}>
      <AuthCallbackClient />
    </Suspense>
  );
}
