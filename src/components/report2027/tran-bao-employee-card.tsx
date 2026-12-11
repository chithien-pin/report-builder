"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";

import type { EmployeeSummaryRow } from "@/lib/report2027/types";
import { cn, formatMillionTrShort, formatNumber, formatPctVi, formatVnd } from "@/lib/utils";

import { EmployeeDetailDialog2027 } from "./employee-detail-dialog";
import { MiniProgress, SectionHeader } from "./progress";

function hasTranBaoSignal(row: EmployeeSummaryRow): boolean {
  const g = row.groups["tran-bao"];
  return (
    g.revenue > 0 ||
    g.slKh > 0 ||
    g.slPayroll > 0 ||
    g.targetRevenue > 0 ||
    g.targetSlKh > 0 ||
    g.targetSlPayroll > 0
  );
}

export function TranBaoEmployeeCard({
  rows,
  reportDate,
}: {
  rows: EmployeeSummaryRow[];
  reportDate: string;
}) {
  const [selected, setSelected] = useState<EmployeeSummaryRow | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const tbRows = useMemo(() => {
    return rows
      .filter(hasTranBaoSignal)
      .sort((a, b) => {
        const ga = a.groups["tran-bao"];
        const gb = b.groups["tran-bao"];
        const pa = ga.pctSlKh ?? ga.pctRevenue ?? -1;
        const pb = gb.pctSlKh ?? gb.pctRevenue ?? -1;
        if (pb !== pa) return pb - pa;
        return gb.slKh - ga.slKh || gb.revenue - ga.revenue;
      });
  }, [rows]);

  if (tbRows.length === 0) return null;

  return (
    <>
      <div className="soft-card mb-5 overflow-hidden">
        <SectionHeader
          title="Hiệu suất TVV — Trân Bảo"
          badge={`${tbRows.length} TVV`}
          description="Đối chiếu target Trân Bảo · SL (miếng) + DT · bấm hàng xem chi tiết"
        />

        <div className="overflow-auto px-2 pb-2 pt-2">
          <div className="overflow-auto rounded-xl border border-border/60">
            <table className="w-full min-w-[640px] border-collapse text-xs">
              <thead>
                <tr className="bg-coral-soft/40 text-left text-[11px] text-muted-foreground">
                  <th className="sticky left-0 z-10 bg-coral-soft/90 px-2.5 py-2 font-medium backdrop-blur">
                    Nhân viên
                  </th>
                  <th className="min-w-[8rem] px-2 py-2 text-center font-medium">
                    <span className="block">SL KH</span>
                    <span className="mt-0.5 block text-[9px] font-normal uppercase tracking-wide">
                      Miếng
                    </span>
                  </th>
                  <th className="min-w-[8rem] px-2 py-2 text-center font-medium">
                    <span className="block">SL TL</span>
                    <span className="mt-0.5 block text-[9px] font-normal uppercase tracking-wide">
                      Chỉ
                    </span>
                  </th>
                  <th className="min-w-[8rem] px-2 py-2 text-center font-medium">
                    <span className="block">Doanh thu</span>
                    <span className="mt-0.5 block text-[9px] font-normal uppercase tracking-wide">
                      DT
                    </span>
                  </th>
                  <th className="w-7" />
                </tr>
              </thead>
              <tbody>
                {tbRows.map((row, idx) => {
                  const g = row.groups["tran-bao"];
                  const weak = g.pctSlKh != null && g.pctSlKh < 0.7;
                  return (
                    <tr
                      key={row.code || row.name}
                      className={cn(
                        "cursor-pointer border-t border-border/40 transition-colors hover:bg-coral-soft/30",
                        weak && "bg-coral-soft/20",
                        !weak && idx % 2 === 1 && "bg-lavender-soft/20",
                      )}
                      onClick={() => {
                        setSelected(row);
                        setDialogOpen(true);
                      }}
                    >
                      <td
                        className={cn(
                          "sticky left-0 z-10 px-2.5 py-1.5 backdrop-blur",
                          weak
                            ? "bg-coral-soft/50"
                            : idx % 2 === 1
                              ? "bg-lavender-soft/90"
                              : "bg-card/95",
                        )}
                      >
                        <p className="max-w-[9rem] truncate text-[12px] font-semibold leading-tight">
                          {row.name}
                        </p>
                        {row.code ? (
                          <p className="text-[10px] text-muted-foreground">{row.code}</p>
                        ) : null}
                      </td>
                      <td className="px-1.5 py-1.5 align-middle">
                        <MetricCell
                          actual={g.slKh}
                          target={g.targetSlKh}
                          pct={g.pctSlKh}
                          formatActual={formatNumber}
                          tip={`SL KH ${formatNumber(g.slKh)} / ${formatNumber(g.targetSlKh)}`}
                          tone="coral"
                        />
                      </td>
                      <td className="px-1.5 py-1.5 align-middle">
                        <MetricCell
                          actual={g.slPayroll}
                          target={g.targetSlPayroll}
                          pct={g.pctSlPayroll}
                          formatActual={formatNumber}
                          tip={`SL TL ${formatNumber(g.slPayroll)} / ${formatNumber(g.targetSlPayroll)} chỉ`}
                          tone="coral"
                        />
                      </td>
                      <td className="px-1.5 py-1.5 align-middle">
                        <MetricCell
                          actual={g.revenue}
                          target={g.targetRevenue}
                          pct={g.pctRevenue}
                          formatActual={formatMillionTrShort}
                          tip={`DT ${formatVnd(g.revenue)} / ${formatVnd(g.targetRevenue)}`}
                          tone="primary"
                        />
                      </td>
                      <td className="px-1 py-1.5 text-muted-foreground">
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <EmployeeDetailDialog2027
        row={selected}
        reportDate={reportDate}
        open={dialogOpen}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) setSelected(null);
        }}
      />
    </>
  );
}

function MetricCell({
  actual,
  target,
  pct,
  formatActual,
  tip,
  tone,
}: {
  actual: number;
  target: number;
  pct: number | null;
  formatActual: (n: number) => string;
  tip: string;
  tone: "primary" | "coral";
}) {
  const good = (pct ?? 0) >= 1;
  return (
    <div className="space-y-0.5" title={`${tip} (${formatPctVi(pct)})`}>
      <p className="text-center tabular-nums leading-tight">
        <span className="font-bold text-foreground">{formatActual(actual)}</span>
        <span className="text-muted-foreground"> / {formatActual(target)}</span>
      </p>
      <p
        className={cn(
          "text-center text-[11px] font-bold tabular-nums",
          good ? "text-success" : tone === "coral" ? "text-coral" : "text-primary",
        )}
      >
        {formatPctVi(pct)}
      </p>
      <MiniProgress pct={pct} tone={tone} />
    </div>
  );
}
