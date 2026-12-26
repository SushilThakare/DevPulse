"use client";

import { useId } from "react";
import { AlertIcon, RefreshIcon } from "@/components/Icons";

interface ErrorPanelProps {
  label: string;
  title: string;
  body: string;
  onRetry: () => void;
  secondary?: {
    label: string;
    href: string;
  };
}

export function ErrorPanel({
  label,
  title,
  body,
  onRetry,
  secondary,
}: ErrorPanelProps) {
  const headingId = useId();

  return (
    <section
      role="alert"
      aria-labelledby={headingId}
      className="w-full rounded-[14px] border border-line bg-surface p-5 sm:p-7"
    >
      <span
        aria-hidden="true"
        className="flex size-10 items-center justify-center rounded-lg border border-line bg-raised text-danger"
      >
        <AlertIcon className="size-4" />
      </span>
      <p className="mt-5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <h1
        id={headingId}
        className="mt-1.5 text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[1.75rem]"
      >
        {title}
      </h1>
      <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-muted">
        {body}
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors duration-150 hover:bg-accent-strong active:translate-y-px sm:w-auto"
        >
          <RefreshIcon className="size-4 shrink-0" />
          Try again
        </button>
        {secondary ? (
          <a
            href={secondary.href}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-line bg-surface px-5 text-sm font-medium text-foreground transition-colors duration-150 hover:border-line-strong hover:bg-raised sm:w-auto"
          >
            {secondary.label}
          </a>
        ) : null}
      </div>
    </section>
  );
}
