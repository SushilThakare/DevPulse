"use client";

import { useEffect } from "react";
import { BrandMark } from "@/components/BrandMark";
import { ErrorPanel } from "@/components/ErrorPanel";

export default function RootError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Page error boundary caught an error:", error);
  }, [error]);

  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden px-5 py-6 sm:px-8 sm:py-8">
      <div
        aria-hidden="true"
        className="dot-backdrop pointer-events-none absolute inset-0"
      />
      <div className="relative">
        <BrandMark />
      </div>
      <div className="relative flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-[560px]">
          <ErrorPanel
            label="Page interrupted"
            title="Something went wrong"
            body="DevPulse couldn't finish loading this page. Your session is unchanged. Try again, or return to sign in to start over."
            onRetry={retry}
            secondary={{ label: "Return to sign in", href: "/login" }}
          />
        </div>
      </div>
      <p className="relative text-center font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
        DevPulse
      </p>
    </main>
  );
}
