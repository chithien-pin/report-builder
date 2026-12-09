"use client";

import { cn, formatNumber, formatPctVi } from "@/lib/utils";

export function ProgressBar({
  label,
  actual,
  target,
  pct,
  tone,
  footnote,
}: {
  label: string;
  actual: number;
  target: number;
  pct: number | null;
  tone: "primary" | "coral";
  footnote?: string;
}) {
  const fullPct = pct ?? (target > 0 ? actual / target : null);
  const ratio = fullPct != null ? Math.min(fullPct, 1) : 0;
  const displayPct = fullPct != null ? fullPct * 100 : 0;
  const good = displayPct >= 100;
  const barCls = tone === "primary" ? "bg-primary" : "bg-coral";
  const trackCls = tone === "primary" ? "bg-lavender-soft" : "bg-coral-soft";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">{label}</p>
          <p className="mt-0.5 break-all text-xs text-muted-foreground">
            {formatNumber(actual)} /{" "}
            <strong className={tone === "primary" ? "text-primary" : "text-coral"}>
              {formatNumber(target)}
            </strong>
          </p>
        </div>
        <p
          className={cn(
            "shrink-0 self-start text-lg font-bold tabular-nums leading-none",
            good ? "text-success" : tone === "primary" ? "text-primary" : "text-coral",
          )}
        >
          {formatPctVi(fullPct)}
        </p>
      </div>
      <div className={cn("h-3 w-full shrink-0 overflow-hidden rounded-full", trackCls)}>
        <div
          className={cn("h-full rounded-full transition-all duration-500", barCls)}
          style={{ width: `${Math.min(ratio * 100, 100)}%` }}
        />
      </div>
      {footnote ? (
        <p className="text-[11px] leading-snug text-muted-foreground">{footnote}</p>
      ) : null}
    </div>
  );
}

export function MiniProgress({
  pct,
  tone,
}: {
  pct: number | null;
  tone: "primary" | "coral";
}) {
  const ratio = pct != null ? Math.min(Math.max(pct, 0), 1) : 0;
  const barCls = tone === "primary" ? "bg-primary" : "bg-coral";
  const trackCls = tone === "primary" ? "bg-lavender-soft" : "bg-coral-soft";

  return (
    <div className={cn("h-1.5 w-full min-w-[4.5rem] overflow-hidden rounded-full", trackCls)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500", barCls)}
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  );
}

export function SectionHeader({
  title,
  badge,
  description,
}: {
  title: string;
  badge?: string;
  description?: string;
}) {
  return (
    <div className="border-b border-border/60 px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="h-5 w-1 rounded-full bg-primary" />
        <h2 className="text-base font-bold">{title}</h2>
        {badge ? (
          <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-xs font-medium text-primary">
            {badge}
          </span>
        ) : null}
      </div>
      {description ? (
        <p className="mt-1.5 text-xs text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}
