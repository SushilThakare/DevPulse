"use client";

import { useEffect } from "react";
import { ErrorPanel } from "@/components/ErrorPanel";
import "./globals.css";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary caught an error:", error);
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Something went wrong · DevPulse</title>
      </head>
      <body
        className="min-h-full bg-background text-foreground"
        style={{
          fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
        }}
      >
        <main className="relative isolate flex min-h-dvh flex-col overflow-hidden px-5 py-6 sm:px-8 sm:py-8">
          <div
            aria-hidden="true"
            className="dot-backdrop pointer-events-none absolute inset-0"
          />
          <div className="relative inline-flex min-h-11 items-center gap-2.5 self-start">
            <svg
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 24 24"
              className="size-6 shrink-0"
            >
              <g fill="var(--accent)">
                <circle cx="3" cy="12" r="1.5" />
                <circle cx="7" cy="12" r="1.5" />
                <circle cx="10.5" cy="7.5" r="2" />
                <circle cx="13.5" cy="16.5" r="2" />
                <circle cx="16.5" cy="10.5" r="2" />
                <circle cx="20.5" cy="12" r="1.5" fillOpacity="0.55" />
              </g>
            </svg>
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">
              DevPulse
            </span>
          </div>
          <div className="relative flex flex-1 items-center justify-center py-12">
            <div className="w-full max-w-[560px]">
              <ErrorPanel
                label="Application error"
                title="DevPulse hit an unexpected error"
                body="The page couldn't be rendered. Try again, or reload from the home page to get back to your workspace."
                onRetry={retry}
                secondary={{ label: "Go to home", href: "/" }}
              />
            </div>
          </div>
          <p className="relative text-center font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            DevPulse
          </p>
        </main>
      </body>
    </html>
  );
}
