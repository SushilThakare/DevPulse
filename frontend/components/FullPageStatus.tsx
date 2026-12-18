import { BrandMark } from "@/components/BrandMark";

export function FullPageStatus({ message }: { message: string }) {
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
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="flex flex-col items-center gap-4 text-center"
        >
          <p className="text-[17px] font-medium tracking-[-0.01em] text-foreground">
            {message}
          </p>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="loading-dot size-1.5 rounded-full bg-accent" />
            <span className="loading-dot size-1.5 rounded-full bg-accent" />
            <span className="loading-dot size-1.5 rounded-full bg-accent" />
          </div>
        </div>
      </div>
    </main>
  );
}
