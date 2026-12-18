"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { BrandMark } from "@/components/BrandMark";
import { FullPageStatus } from "@/components/FullPageStatus";
import { GitHubMark } from "@/components/GitHubMark";
import { AlertIcon } from "@/components/Icons";
import { PulseStrip } from "@/components/PulseStrip";
import { API_URL } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

const ERROR_MESSAGES: Record<string, string> = {
  no_code:
    "GitHub didn't send an authorization code. Try connecting again.",
  access_denied:
    "GitHub access was cancelled. Connect again when you're ready.",
  oauth_failed:
    "We couldn't finish signing you in with GitHub. Please try again.",
  no_token: "That sign-in link was incomplete. Start again below.",
  session_expired: "Your session has expired. Sign in again to continue.",
};

const FALLBACK_ERROR = "Something went wrong during sign-in. Please try again.";

function errorMessageFor(code: string | null): string | null {
  if (!code) return null;
  return ERROR_MESSAGES[code] ?? FALLBACK_ERROR;
}

function LoginShell({ errorCode }: { errorCode: string | null }) {
  const router = useRouter();
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const errorMessage = errorMessageFor(errorCode);

  useEffect(() => {
    if (hasHydrated && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [hasHydrated, isAuthenticated, router]);

  if (hasHydrated && isAuthenticated) {
    return <FullPageStatus message="You're signed in. Opening your dashboard…" />;
  }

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

        <div className="grid flex-1 items-center gap-10 py-10 md:grid-cols-[minmax(0,1fr)_380px] md:gap-16 md:py-12">
          <section aria-labelledby="login-heading" className="max-w-[540px]">
            <h1
              id="login-heading"
              className="text-[2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[2.5rem]"
            >
              Sign in to DevPulse
            </h1>
            <p className="mt-4 max-w-[48ch] text-[15px] leading-relaxed text-muted">
              Turn your GitHub activity into a weekly pulse — commits, pull
              requests, streaks, and a plain-language weekly report.
            </p>

            <div className="mt-8">
              <div
                role="alert"
                aria-live="assertive"
                aria-atomic="true"
                className={errorMessage ? "mb-5" : undefined}
              >
                {errorMessage ? (
                  <div className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-surface px-4 py-3 text-sm leading-relaxed text-danger-ink">
                    <AlertIcon className="mt-0.5 size-4 shrink-0 text-danger" />
                    <p>{errorMessage}</p>
                  </div>
                ) : null}
              </div>

              <a
                href={`${API_URL}/api/auth/github`}
                className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-accent px-5 text-[15px] font-medium text-accent-ink transition-colors duration-150 hover:bg-accent-strong active:translate-y-px sm:w-auto sm:min-w-[280px]"
              >
                <GitHubMark className="size-5 shrink-0" />
                Continue with GitHub
              </a>

              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                OAuth via GitHub · No DevPulse password
              </p>
            </div>

            <div className="mt-8 border-t border-line pt-6">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                What DevPulse asks for
              </h2>
              <dl className="mt-3 space-y-3 text-sm leading-relaxed">
                <div className="grid gap-1 sm:grid-cols-[92px_1fr] sm:gap-4">
                  <dt className="font-mono text-xs text-foreground">
                    read:user
                  </dt>
                  <dd className="text-muted">
                    Your GitHub profile — username, display name, avatar, and
                    public email.
                  </dd>
                </div>
                <div className="grid gap-1 sm:grid-cols-[92px_1fr] sm:gap-4">
                  <dt className="font-mono text-xs text-foreground">repo</dt>
                  <dd className="text-muted">
                    Repository and contribution activity for your dashboard.
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                You can revoke access at any time in GitHub → Settings →
                Applications.
              </p>
            </div>
          </section>

          <aside
            aria-label="Sign-in sequence"
            className="rounded-[14px] border border-line bg-surface p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                Auth sequence
              </span>
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-accent"
                />
                GitHub OAuth
              </span>
            </div>

            <PulseStrip className="mt-5 h-auto w-full" />

            <ol className="mt-5 divide-y divide-line border-y border-line">
              <li className="flex items-start gap-3 py-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent"
                />
                <div>
                  <p className="text-sm text-foreground">Redirect to GitHub</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    Approve access for read:user and repo.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3 py-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-line-strong"
                />
                <div>
                  <p className="text-sm text-foreground">Verify your profile</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    DevPulse reads your GitHub profile once you approve.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3 py-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-line-strong"
                />
                <div>
                  <p className="text-sm text-foreground">Open your dashboard</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    You land in your private workspace, signed in.
                  </p>
                </div>
              </li>
            </ol>

            <p className="mt-5 text-xs leading-relaxed text-muted">
              DevPulse never sees your GitHub password. Your profile and
              repository activity are only used to build your dashboard.
            </p>
          </aside>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <span>DevPulse</span>
          <span>Developer productivity dashboard</span>
        </footer>
      </div>
    </main>
  );
}

function LoginWithParams() {
  const searchParams = useSearchParams();
  return <LoginShell errorCode={searchParams.get("error")} />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginShell errorCode={null} />}>
      <LoginWithParams />
    </Suspense>
  );
}
