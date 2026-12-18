import Link from "next/link";

export function BrandMark({ href }: { href?: string }) {
  const content = (
    <span className="inline-flex min-h-11 items-center gap-2.5">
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
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex min-h-11 items-center rounded-lg transition-opacity hover:opacity-90"
      >
        {content}
      </Link>
    );
  }

  return content;
}
