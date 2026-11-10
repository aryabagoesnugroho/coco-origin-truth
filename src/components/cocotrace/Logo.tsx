import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-card",
        className,
      )}
    >
      <svg viewBox="0 0 32 32" className="size-6" aria-hidden="true" fill="none">
        {/* palm leaf */}
        <path
          d="M6 14c3-6 10-8 16-5-5 0-9 2-11 6"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path d="M9 12c1-4 6-7 11-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
        {/* sugar block */}
        <rect x="12" y="15" width="13" height="11" rx="3" fill="currentColor" opacity=".95" />
        <path d="m15.5 20.5 2.2 2.2 4-4.4" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Logo({ className, subtitle = true }: { className?: string; subtitle?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-semibold tracking-tight">
          Coco<span className="text-caramel">Trace</span>
        </span>
        {subtitle && (
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Gula Kelapa Terverifikasi
          </span>
        )}
      </span>
    </span>
  );
}
