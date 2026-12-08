"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";

import { buildGroupDetail2027, type GroupDetail2027 } from "@/lib/report2027/detail";
import type {
  DailyRow2027,
  EmployeeSummaryRow,
  GroupSummaryRow,
  TopProductRow,
} from "@/lib/report2027/types";
import { cn, formatNumber, formatPctVi, formatVnd } from "@/lib/utils";

import { GroupDetailDialog2027 } from "./group-detail-dialog";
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
  employees,
  daily,
  products,
}: {
  rows: GroupSummaryRow[];
  reportDate: string;
  employees: EmployeeSummaryRow[];
  daily: DailyRow2027[];
  products: TopProductRow[];
}) {
  const total = rows.find((r) => r.groupId === "total");
  const tranBao = rows.find((r) => r.groupId === "tran-bao");
  const groups = rows.filter(
    (r) => r.groupId !== "total" && r.groupId !== "total-plus-tb",
  );
  const [selected, setSelected] = useState<GroupSummaryRow | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const detail: GroupDetail2027 | null = useMemo(() => {
    if (!selected) return null;
    return buildGroupDetail2027({
      row: selected,
      employees,
      daily,
      products,
    });
  }, [selected, employees, daily, products]);

  function openGroup(row: GroupSummaryRow) {
    setSelected(row);
    setDialogOpen(true);
  }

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

      {tranBao ? (
        <div className="soft-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-4">
            <div>
              <p className="text-sm font-medium text-foreground">Trân Bảo</p>
              <p className="text-xs text-muted-foreground">
                Chỉ nhóm Trân Bảo · lũy kế đến {formatDateVi(reportDate)}
              </p>
            </div>
            <span className="rounded-full bg-coral-soft px-3 py-1 text-xs font-medium text-coral">
              TB
            </span>
          </div>
          <div className="grid gap-8 px-5 py-5 sm:grid-cols-2 sm:gap-10">
            <ProgressBar
              label="Doanh thu"
              actual={tranBao.revenue.actualMtd}
              target={tranBao.revenue.targetMonth}
              pct={tranBao.revenue.pctMonth}
              tone="primary"
            />
            <ProgressBar
              label="Sản lượng KH"
              actual={tranBao.slKh.actualMtd}
              target={tranBao.slKh.targetMonth}
              pct={tranBao.slKh.pctMonth}
              tone="coral"
            />
          </div>
        </div>
      ) : null}

      <div className="soft-card overflow-hidden">
        <SectionHeader
          title="Theo nhóm hàng"
          badge={formatDateVi(reportDate)}
          description="Lũy kế tháng · bấm nhóm để xem chi tiết ngày / TVV / top SP"
        />
        <div className="overflow-auto px-2 pb-2 pt-2">
          <div className="overflow-auto rounded-xl border border-border/60">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="bg-lavender-soft/50 text-left text-xs text-muted-foreground">
                  <th className="px-3 py-2.5 font-medium">Nhóm</th>
                  <th className="px-3 py-2.5 text-right font-medium">Doanh thu thực / KH</th>
                  <th className="px-3 py-2.5 text-right font-medium">% DT</th>
                  <th className="px-3 py-2.5 text-right font-medium">Tỉ trọng</th>
                  <th className="px-3 py-2.5 text-right font-medium">SL KH thực / KH</th>
                  <th className="px-3 py-2.5 text-right font-medium">% SL</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {groups.map((row) => (
                  <GroupRow
                    key={String(row.groupId)}
                    row={row}
                    onOpen={() => openGroup(row)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <GroupDetailDialog2027
        detail={detail}
        reportDate={reportDate}
        open={dialogOpen}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) setSelected(null);
        }}
      />
    </div>
  );
}

function GroupRow({ row, onOpen }: { row: GroupSummaryRow; onOpen: () => void }) {
  const isTb = row.groupId === "tran-bao";
  const dtGood = (row.revenue.pctMonth ?? 0) >= 1;
  const dtWeak = row.revenue.pctMonth != null && row.revenue.pctMonth < 0.7;
  const slGood = (row.slKh.pctMonth ?? 0) >= 1;
  const slWeak = row.slKh.pctMonth != null && row.slKh.pctMonth < 0.7;
  const weak = dtWeak || slWeak;

  return (
    <tr
      className={cn(
        "cursor-pointer border-t border-border/40 transition-colors hover:bg-lavender-soft/50",
        weak && "bg-coral-soft/30",
        isTb && !weak && "bg-coral-soft/15",
      )}
      onClick={onOpen}
    >
      <td className="px-3 py-2.5 font-medium">
        <span className="inline-flex items-center gap-1.5">
          {row.label}
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        </span>
      </td>
      <td className="px-3 py-2.5 text-right tabular-nums">
        <span className="font-bold text-foreground">{formatVnd(row.revenue.actualMtd)}</span>
        <span className="text-muted-foreground"> / {formatVnd(row.revenue.targetMonth)}</span>
      </td>
      <td
        className={cn(
          "px-3 py-2.5 text-right font-bold tabular-nums",
          dtGood ? "text-success" : "text-primary",
        )}
      >
        {formatPctVi(row.revenue.pctMonth)}
      </td>
      <td className="px-3 py-2.5 text-right font-medium tabular-nums text-foreground">
        {row.share != null ? formatPctVi(row.share) : "—"}
      </td>
      <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
        <span className="font-bold text-foreground">{formatNumber(row.slKh.actualMtd)}</span>
        <span className="text-muted-foreground"> / {formatNumber(row.slKh.targetMonth)}</span>
      </td>
      <td
        className={cn(
          "px-3 py-2.5 text-right font-bold tabular-nums",
          slGood ? "text-success" : "text-coral",
        )}
      >
        {formatPctVi(row.slKh.pctMonth)}
      </td>
      <td className="px-2 py-2.5 text-muted-foreground">
        <ChevronRight className="h-4 w-4" aria-hidden />
      </td>
    </tr>
  );
}
