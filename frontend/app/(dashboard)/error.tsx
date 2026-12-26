"use client";

import { useEffect } from "react";
import { ErrorPanel } from "@/components/ErrorPanel";

export default function DashboardError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard view error boundary caught an error:", error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-[1180px] px-5 py-7 sm:px-8 md:px-10 md:py-10"
    >
      <ErrorPanel
        label="View interrupted"
        title="This view hit a snag"
        body="Something unexpected interrupted this page before it could finish. Your GitHub data and saved reports are still safe. Try again to reload this view, or use the navigation to open another page."
        onRetry={retry}
      />
    </main>
  );
}
