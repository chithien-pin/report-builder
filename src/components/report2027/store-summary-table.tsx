"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import type { GroupSummaryRow } from "@/lib/report2027/types";
import { cn, formatNumber, formatPctVi } from "@/lib/utils";

import { ProgressBar, SectionHeader } from "./progress";

function formatDateVi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function KpiTile({
  label,
  actual,
  target,
  pct,
  tone,
}: {
  label: string;
  actual: number;
  target: number;
  pct: number | null;
  tone: "primary" | "coral";
}) {
  const good = pct != null && pct >= 1;
  const Arrow = good ? ArrowUpRight : ArrowDownRight;
  const toneCls =
    tone === "primary" ? "bg-lavender-soft text-primary" : "bg-coral-soft text-coral";

  return (
    <div className="soft-card px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-full", toneCls)}>
          <Arrow className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight">{formatNumber(actual)}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        CT {formatNumber(target)}
        {pct != null && (
          <span className={cn("ml-2 font-medium", good ? "text-success" : "text-coral")}>
            {Math.round(pct * 1000) / 10}%
          </span>
        )}
      </p>
    </div>
  );
}

export function StoreSummaryTable({
  rows,
  reportDate,
}: {
  rows: GroupSummaryRow[];
  reportDate: string;
}) {
  const total = rows.find((r) => r.groupId === "total");
  const plus = rows.find((r) => r.groupId === "total-plus-tb");
  const groups = rows.filter(
    (r) => r.groupId !== "total" && r.groupId !== "total-plus-tb",
  );

  return (
    <div className="space-y-6">
      {total ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <KpiTile
            label="Doanh thu ngày (6 nhóm)"
            actual={total.revenue.actualDay}
            target={total.revenue.targetDay}
            pct={total.revenue.pctDay}
            tone="primary"
          />
          <KpiTile
            label="SL KH ngày (6 nhóm)"
            actual={total.slKh.actualDay}
            target={total.slKh.targetDay}
            pct={total.slKh.pctDay}
            tone="coral"
          />
        </div>
      ) : null}

      {total ? (
        <div className="soft-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-4">
            <div>
              <p className="text-sm font-medium text-foreground">KPI cả tháng</p>
              <p className="text-xs text-muted-foreground">
                Lũy kế đến {formatDateVi(reportDate)}
              </p>
            </div>
            <span className="rounded-full bg-lavender-soft px-3 py-1 text-xs font-medium text-primary">
              TỔNG 6 nhóm
            </span>
          </div>
          <div className="grid gap-8 px-5 py-5 sm:grid-cols-2 sm:gap-10">
            <ProgressBar
              label="Doanh thu"
              actual={total.revenue.actualMtd}
              target={total.revenue.targetMonth}
              pct={total.revenue.pctMonth}
              tone="primary"
              footnote={
                total.revenue.projectedPct != null
                  ? `% dự kiến ${formatPctVi(total.revenue.projectedPct)} · còn ${formatNumber(total.revenue.remaining)}`
                  : undefined
              }
            />
            <ProgressBar
              label="Sản lượng KH"
              actual={total.slKh.actualMtd}
              target={total.slKh.targetMonth}
              pct={total.slKh.pctMonth}
              tone="coral"
              footnote={
                total.slKh.projectedPct != null
                  ? `% dự kiến ${formatPctVi(total.slKh.projectedPct)}`
                  : undefined
              }
            />
          </div>
        </div>
      ) : null}

      {plus ? (
        <div className="soft-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-4">
            <div>
              <p className="text-sm font-medium text-foreground">Tổng + Trân Bảo</p>
              <p className="text-xs text-muted-foreground">
                6 nhóm cộng doanh thu / SL Trân Bảo
              </p>
            </div>
            <span className="rounded-full bg-coral-soft px-3 py-1 text-xs font-medium text-coral">
              + TB
            </span>
          </div>
          <div className="grid gap-8 px-5 py-5 sm:grid-cols-2 sm:gap-10">
            <ProgressBar
              label="Doanh thu + TB"
              actual={plus.revenue.actualMtd}
              target={plus.revenue.targetMonth}
              pct={plus.revenue.pctMonth}
              tone="primary"
            />
            <ProgressBar
              label="SL + TB"
              actual={plus.slKh.actualMtd}
              target={plus.slKh.targetMonth}
              pct={plus.slKh.pctMonth}
              tone="coral"
            />
          </div>
        </div>
      ) : null}

      <div className="soft-card overflow-hidden">
        <SectionHeader
          title="Theo nhóm hàng"
          badge={formatDateVi(reportDate)}
          description="Chỉ tiêu ngày = (tháng − đã đạt trước ngày) / ngày còn lại"
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] border-collapse text-sm">
            <thead>
              <tr className="bg-lavender-soft text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="whitespace-nowrap px-4 py-3 font-medium">Nhóm</th>
                <th className="whitespace-nowrap px-3 py-3 font-medium">Tiêu chí</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">TT ngày</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">KH ngày</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">% ngày</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">TT tháng</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">KH tháng</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">% tháng</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">Còn lại</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">% DK</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-medium">Đóng góp</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((row) => (
                <GroupBlock key={String(row.groupId)} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function GroupBlock({ row }: { row: GroupSummaryRow }) {
  const metrics = [
    { label: "Doanh thu", m: row.revenue },
    { label: "SL KH", m: row.slKh },
    { label: "SL TL", m: row.slPayroll },
  ] as const;
  const isTb = row.groupId === "tran-bao";

  return (
    <>
      {metrics.map((item, idx) => {
        const good = (item.m.pctMonth ?? 0) >= 1;
        const low = item.m.pctMonth != null && item.m.pctMonth < 0.8;
        return (
          <tr
            key={`${row.groupId}-${item.label}`}
            className={cn(
              "border-b border-border/40",
              idx === 0 && isTb && "bg-coral-soft/25",
              idx > 0 && isTb && "bg-coral-soft/15",
              idx % 2 === 1 && !isTb && "bg-lavender-soft/30",
            )}
          >
            {idx === 0 ? (
              <td className="px-4 py-2.5 align-top font-semibold" rowSpan={3}>
                {row.label}
              </td>
            ) : null}
            <td className="px-3 py-2.5 text-muted-foreground">{item.label}</td>
            <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
              {formatNumber(item.m.actualDay)}
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-muted-foreground">
              {formatNumber(item.m.targetDay)}
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
              {formatPctVi(item.m.pctDay)}
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums font-medium">
              {formatNumber(item.m.actualMtd)}
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-muted-foreground">
              {formatNumber(item.m.targetMonth)}
            </td>
            <td
              className={cn(
                "whitespace-nowrap px-3 py-2.5 text-right tabular-nums font-medium",
                good ? "text-success" : low ? "text-coral" : "text-primary",
              )}
            >
              {formatPctVi(item.m.pctMonth)}
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
              {formatNumber(item.m.remaining)}
            </td>
            <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
              {formatPctVi(item.m.projectedPct)}
            </td>
            {idx === 0 ? (
              <td
                className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums font-medium"
                rowSpan={3}
              >
                {row.share != null ? formatPctVi(row.share) : "—"}
              </td>
            ) : null}
          </tr>
        );
      })}
    </>
  );
}
