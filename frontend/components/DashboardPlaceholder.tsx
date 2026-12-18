"use client";

import Image from "next/image";
import { useAuthStore } from "@/store/authStore";

function formatJoined(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function DashboardPlaceholder() {
  const user = useAuthStore((state) => state.user);

  if (!user) return null;

  const details = [
    { label: "GitHub handle", value: `@${user.username}` },
    { label: "Email", value: user.email ?? "Not shared on GitHub" },
    { label: "Member since", value: formatJoined(user.createdAt) },
  ];

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-[1040px] px-5 py-8 sm:px-8 md:px-10 md:py-12"
    >
      <div className="flex items-center gap-3.5 sm:gap-4">
        {user.avatarUrl ? (
          <Image
            src={user.avatarUrl}
            alt=""
            width={56}
            height={56}
            priority
            unoptimized
            className="size-12 shrink-0 rounded-full border border-line sm:size-14"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-full border border-line bg-raised font-mono text-base text-muted sm:size-14"
          >
            {user.displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-xl font-semibold leading-tight tracking-[-0.02em] text-foreground [overflow-wrap:anywhere] sm:text-2xl md:text-[1.75rem]">
            Welcome back, {user.displayName}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Your DevPulse session is connected and verified.
          </p>
        </div>
      </div>

      <section
        aria-labelledby="session-heading"
        className="mt-8 rounded-[14px] border border-line bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="session-heading"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted"
          >
            Session
          </h2>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-raised px-3 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-foreground">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-accent"
            />
            Signed in
          </span>
        </div>

        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          You&apos;re signed in as{" "}
          <span className="font-mono text-foreground">@{user.username}</span>.
        </p>

        <dl className="mt-6 divide-y divide-line border-y border-line">
          {details.map((row) => (
            <div
              key={row.label}
              className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3"
            >
              <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                {row.label}
              </dt>
              <dd className="text-sm text-foreground">{row.value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-6 text-sm leading-relaxed text-muted">
          This is the authenticated shell placeholder. Activity, contribution
          history, streaks, and weekly reports will appear here once those
          panels ship.
        </p>
      </section>
    </main>
  );
}
