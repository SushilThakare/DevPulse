import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden px-5 py-6 sm:px-8 sm:py-8">
      <div
        aria-hidden="true"
        className="dot-backdrop pointer-events-none absolute inset-0"
      />
      <div className="relative">
        <BrandMark href="/dashboard" />
      </div>
      <div className="relative flex flex-1 items-center justify-center py-12">
        <section
          aria-labelledby="not-found-heading"
          className="w-full max-w-[560px] rounded-[14px] border border-line bg-surface p-5 sm:p-7"
        >
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            404 · Not found
          </p>
          <h1
            id="not-found-heading"
            className="mt-1.5 text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[1.75rem]"
          >
            This page wasn&apos;t found
          </h1>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-muted">
            The address may be mistyped or the page may have moved. Head back
            to your workspace to keep going.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors duration-150 hover:bg-accent-strong active:translate-y-px sm:w-auto"
          >
            Back to dashboard
          </Link>
        </section>
      </div>
      <p className="relative text-center font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
        DevPulse
      </p>
    </main>
  );
}
