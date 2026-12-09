"use client";

import type { ComponentType, ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Boxes, Percent, TrendingUp } from "lucide-react";

import type { MonthKpiSummary, OverviewOpsKpi } from "@/lib/report/types";
import { cn, formatMillionTr, formatNumber, formatPctVi, formatVnd } from "@/lib/utils";

function formatTyShort(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toLocaleString("vi-VN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} tỷ`;
  }
  return formatMillionTr(value);
}

/** Soft-card KPI giống báo cáo 2027: số lớn + CT + %. */
function HeroKpiTile({
  label,
  value,
  target,
  pct,
  footnote,
  tone,
}: {
  label: string;
  value: string;
  target?: string | null;
  pct?: number | null;
  footnote?: ReactNode;
  tone: "primary" | "coral";
}) {
  const good = pct == null ? true : pct >= 1;
  const Arrow = good ? ArrowUpRight : ArrowDownRight;
  const toneCls =
    tone === "primary" ? "bg-lavender-soft text-primary" : "bg-coral-soft text-coral";

  return (
    <div className="soft-card px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-full", toneCls)}>
          <Arrow className="h-4 w-4" aria-hidden />
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight">{value}</p>
      {(target != null && target !== "") || pct != null ? (
        <p className="mt-1 text-sm text-muted-foreground">
          {target != null && target !== "" ? <>CT {target}</> : null}
          {pct != null ? (
            <span
              className={cn(
                "ml-2 font-medium",
                good ? "text-success" : "text-coral",
              )}
            >
              {Math.round(pct * 1000) / 10}%
            </span>
          ) : null}
        </p>
      ) : null}
      {footnote ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{footnote}</p>
      ) : null}
    </div>
  );
}

function MetricTile({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  className,
  children,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
  tone: "primary" | "coral" | "success" | "lavender";
  className?: string;
  children?: ReactNode;
}) {
  const toneCls = {
    primary: "bg-lavender-soft text-primary",
    coral: "bg-coral-soft text-coral",
    success: "bg-success/15 text-success",
    lavender: "bg-muted text-muted-foreground",
  }[tone];

  return (
    <div className={cn("rounded-2xl border border-border/60 bg-card px-4 py-3.5", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-full", toneCls)}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-xl font-bold tabular-nums tracking-tight md:text-2xl">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      {children}
    </div>
  );
}

export function OverviewOpsKpiCard({
  kpi,
  monthKpi,
  scopeLabel,
  visitorCount,
  missingVisitorDays,
  onOpenAllDays,
}: {
  kpi: OverviewOpsKpi;
  monthKpi?: MonthKpiSummary | null;
  scopeLabel?: string;
  visitorCount: number;
  missingVisitorDays: number;
  onOpenAllDays?: () => void;
}) {
  const cr = visitorCount > 0 ? kpi.orderCount / visitorCount : null;
  const dtTarget = monthKpi?.dtTarget ?? 0;
  const dtPct =
    monthKpi?.dtPct ?? (dtTarget > 0 ? kpi.revenue / dtTarget : null);
  const slTarget = monthKpi?.slTarget ?? 0;
  const slPct = monthKpi?.slPct ?? null;

  return (
    <div className="soft-card mb-5 overflow-hidden">
      <div className="border-b border-border/60 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="h-5 w-1 rounded-full bg-primary" />
          <h2 className="text-base font-bold">Chỉ số vận hành</h2>
          {scopeLabel && (
            <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-xs font-medium text-primary">
              {scopeLabel}
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Tổng hợp theo khoảng ngày đang lọc · khách ghé thăm nhập theo từng ngày ở «Tất cả ngày»
        </p>
      </div>

      <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5">
        <HeroKpiTile
          label="Tổng doanh thu"
          value={formatVnd(kpi.revenue)}
          target={dtTarget > 0 ? formatNumber(dtTarget) : null}
          pct={dtPct}
          footnote={formatTyShort(kpi.revenue)}
          tone="primary"
        />
        <HeroKpiTile
          label="Tổng hóa đơn"
          value={formatNumber(kpi.orderCount)}
          target={null}
          pct={null}
          footnote={
            <>
              Đơn hàng hợp lệ · AOV {formatVnd(kpi.aov)} · {formatNumber(kpi.itemCount)}{" "}
              món
              {slTarget > 0 ? (
                <>
                  {" · "}
                  SL {formatNumber(monthKpi?.slActual ?? 0)}/{formatNumber(slTarget)}
                  {slPct != null ? ` (${Math.round(slPct * 1000) / 10}%)` : ""}
                </>
              ) : null}
            </>
          }
          tone="coral"
        />
        <MetricTile
          label="AOV (giá trị/đơn)"
          value={formatMillionTr(kpi.aov)}
          hint={`${formatVnd(kpi.aov)} / đơn`}
          icon={TrendingUp}
          tone="primary"
        />
        <MetricTile
          label="UPT (SP/hóa đơn)"
          value={formatNumber(kpi.upt)}
          hint={`Tổng ${formatNumber(kpi.itemCount)} món`}
          icon={Boxes}
          tone="success"
        />
        <MetricTile
          label="CR (tỷ lệ chuyển đổi)"
          value={cr != null ? formatPctVi(cr) : "—"}
          hint={
            visitorCount > 0
              ? `${formatNumber(kpi.orderCount)} / ${formatNumber(visitorCount)} khách`
              : "Chưa có khách theo ngày"
          }
          icon={Percent}
          tone="lavender"
        >
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-muted/40 px-2.5 py-2">
              <p className="text-[10px] text-muted-foreground">Số đơn hàng</p>
              <p className="font-semibold tabular-nums">{formatNumber(kpi.orderCount)}</p>
            </div>
            <div className="rounded-xl bg-muted/40 px-2.5 py-2">
              <p className="text-[10px] text-muted-foreground">Khách ghé thăm</p>
              <p className="font-semibold tabular-nums">
                {visitorCount > 0 || missingVisitorDays === 0
                  ? formatNumber(visitorCount)
                  : "—"}
              </p>
            </div>
          </div>
          {missingVisitorDays > 0 ? (
            <p className="mt-2 text-xs text-coral">
              Thiếu {missingVisitorDays} ngày
              {onOpenAllDays ? (
                <>
                  {" · "}
                  <button
                    type="button"
                    className="font-medium underline underline-offset-2"
                    onClick={onOpenAllDays}
                  >
                    Nhập ở Tất cả ngày
                  </button>
                </>
              ) : null}
            </p>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">Đã nhập đủ theo ngày đang lọc</p>
          )}
        </MetricTile>
      </div>
    </div>
  );
}
