"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { BrandMark } from "@/components/BrandMark";
import { FullPageStatus } from "@/components/FullPageStatus";
import { LogoutIcon } from "@/components/Icons";
import { useAuthStore } from "@/store/authStore";

const FUTURE_NAV = ["Activity"] as const;

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!isAuthenticated || !user) {
      if (isAuthenticated) logout();
      router.replace("/login");
    }
  }, [hasHydrated, isAuthenticated, user, logout, router]);

  if (!hasHydrated) {
    return <FullPageStatus message="Checking your session…" />;
  }

  if (!isAuthenticated || !user) {
    return <FullPageStatus message="Redirecting to sign in…" />;
  }

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="min-h-dvh bg-background text-foreground md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-lg focus:bg-accent focus:px-4 focus:text-sm focus:font-medium focus:text-accent-ink"
      >
        Skip to content
      </a>

      <aside className="border-b border-line bg-surface md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-3 px-5 py-4 md:px-5 md:py-5">
          <BrandMark href="/dashboard" />

          <div className="flex items-center gap-2 md:hidden">
            {user.avatarUrl ? (
              <Image
                src={user.avatarUrl}
                alt=""
                width={32}
                height={32}
                unoptimized
                className="size-8 rounded-full border border-line"
              />
            ) : null}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm text-foreground transition-colors duration-150 hover:border-line-strong hover:bg-raised"
            >
              <LogoutIcon className="size-4" />
              Log out
            </button>
          </div>
        </div>

        <nav
          aria-label="Primary"
          className="grid grid-cols-3 gap-1 border-t border-line px-4 py-2 md:flex md:flex-col md:items-stretch md:gap-1 md:border-t-0 md:px-3 md:py-2"
        >
          <Link
            href="/dashboard"
            aria-current={
              isActivePath(pathname, "/dashboard") ? "page" : undefined
            }
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors duration-150 md:justify-start md:gap-2.5 md:px-3 ${
              isActivePath(pathname, "/dashboard")
                ? "bg-raised text-foreground"
                : "text-muted hover:bg-raised hover:text-foreground"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 shrink-0 rounded-full ${
                isActivePath(pathname, "/dashboard")
                  ? "bg-accent"
                  : "bg-transparent"
              }`}
            />
            Dashboard
          </Link>

          {FUTURE_NAV.map((label) => (
            <span
              key={label}
              aria-disabled="true"
              aria-label={`${label} (coming soon)`}
              className="inline-flex min-h-11 cursor-default items-center justify-center gap-1.5 px-1 text-sm text-muted md:justify-start md:gap-2 md:px-3"
            >
              <span
                aria-hidden="true"
                className="hidden size-1.5 shrink-0 rounded-full bg-transparent md:block"
              />
              {label}
              <span
                aria-hidden="true"
                className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
              >
                <span className="md:hidden">Soon</span>
                <span className="hidden md:inline">Coming soon</span>
              </span>
            </span>
          ))}

          <Link
            href="/reports"
            aria-current={isActivePath(pathname, "/reports") ? "page" : undefined}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors duration-150 md:justify-start md:gap-2.5 md:px-3 ${
              isActivePath(pathname, "/reports")
                ? "bg-raised text-foreground"
                : "text-muted hover:bg-raised hover:text-foreground"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 shrink-0 rounded-full ${
                isActivePath(pathname, "/reports")
                  ? "bg-accent"
                  : "bg-transparent"
              }`}
            />
            Reports
          </Link>
        </nav>

        <div className="mt-auto hidden border-t border-line p-4 md:block">
          <div className="flex items-center gap-3">
            {user.avatarUrl ? (
              <Image
                src={user.avatarUrl}
                alt=""
                width={36}
                height={36}
                unoptimized
                className="size-9 rounded-full border border-line"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-full border border-line bg-raised font-mono text-xs text-muted"
              >
                {user.displayName.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {user.displayName}
              </p>
              <p className="truncate font-mono text-xs text-muted">
                @{user.username}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line px-4 text-sm text-foreground transition-colors duration-150 hover:border-line-strong hover:bg-raised"
          >
            <LogoutIcon className="size-4" />
            Log out
          </button>
        </div>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
