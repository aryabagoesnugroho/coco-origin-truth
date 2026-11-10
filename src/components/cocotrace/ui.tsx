import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import type { ProductStatus } from "@/lib/cocotrace-rules";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-1 hidden size-11 items-center justify-center rounded-xl bg-primary-soft text-primary sm:flex">
            <Icon className="size-5" />
          </span>
        )}
        <div>
          <h1 className="font-display text-2xl font-semibold md:text-3xl">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const statusMeta: Record<ProductStatus, { label: string; variant: "success" | "warning" | "danger" }> = {
  terverifikasi: { label: "Terverifikasi", variant: "success" },
  menunggu: { label: "Menunggu", variant: "warning" },
  ditolak: { label: "Ditolak", variant: "danger" },
};

export function StatusBadge({ status, className }: { status: ProductStatus; className?: string }) {
  const meta = statusMeta[status];
  return (
    <Badge variant={meta.variant} className={cn("gap-1.5 rounded-full font-semibold", className)}>
      <span className="size-1.5 rounded-full bg-current" />
      {meta.label}
    </Badge>
  );
}

export function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-xs text-muted-foreground">Belum dianalisis</span>;
  const variant = score >= 80 ? "success" : score >= 60 ? "warning" : "danger";
  return (
    <Badge variant={variant} className="rounded-full font-mono tabular-nums">
      {score}/100
    </Badge>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: "primary" | "caramel" | "success" | "warning";
}) {
  const toneClass = {
    primary: "bg-primary-soft text-primary",
    caramel: "bg-caramel/14 text-caramel",
    success: "bg-success/12 text-success",
    warning: "bg-warning/18 text-warning-foreground",
  }[tone];
  return (
    <div className="animate-fade-up rounded-2xl border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn("flex size-10 items-center justify-center rounded-xl", toneClass)}>
          <Icon className="size-5" />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card shadow-card", className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
          <div>
            {title && <h2 className="text-base font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function ScoreRing({ score, size = 140 }: { score: number; size?: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const tone = score >= 80 ? "text-success" : score >= 60 ? "text-warning" : "text-destructive";
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={r} className="stroke-muted" strokeWidth="10" fill="none" />
        <circle
          cx="60"
          cy="60"
          r={r}
          className={cn("stroke-current transition-[stroke-dashoffset] duration-700", tone)}
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * score) / 100}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-semibold tabular-nums">{score}</span>
        <span className="text-xs text-muted-foreground">dari 100</span>
      </div>
    </div>
  );
}
