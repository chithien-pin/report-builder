"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  buildTvvCommission2027,
  type CommissionPerson2027,
} from "@/lib/report2027/commission";
import { computeTranBaoCommission2027 } from "@/lib/report2027/commission-tran-bao";
import { matchesTranBao } from "@/lib/report2027/classify";
import { useReport2027Store } from "@/lib/report2027/store";
import {
  ALL_GROUP_IDS,
  GROUP_LABELS,
  type EmployeeSummaryRow,
} from "@/lib/report2027/types";
import { cn, formatNumber, formatPctVi, formatVnd } from "@/lib/utils";

import { ProgressBar } from "./progress";

function formatDateVi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function formatCommissionBase(line: {
  base: number;
  baseUnit: "chi" | "vnd" | "mien";
  baseLabel?: string;
}): string {
  if (line.baseLabel) return line.baseLabel;
  if (line.baseUnit === "vnd") return formatVnd(line.base);
  if (line.baseUnit === "mien") return `${formatNumber(line.base)} miếng`;
  return `${formatNumber(line.base)} chỉ`;
}

function EmployeeCommissionSection({ row }: { row: CommissionPerson2027 }) {
  return (
    <section>
      <p className="mb-1.5 text-sm font-semibold">Hoa hồng tạm tính</p>
      <div className="overflow-auto rounded-xl border border-border/60">
        <table className="w-full min-w-[420px] border-collapse text-xs">
          <thead>
            <tr className="bg-lavender-soft/50 text-left text-[11px] text-muted-foreground">
              <th className="px-2 py-1.5 font-medium">Nhóm</th>
              <th className="px-2 py-1.5 text-right font-medium">Cơ sở</th>
              <th className="px-2 py-1.5 text-right font-medium">Đơn giá</th>
              <th className="px-2 py-1.5 text-right font-medium">HH</th>
            </tr>
          </thead>
          <tbody>
            {row.lines.map((line) => (
              <tr key={line.key} className="border-t border-border/40">
                <td className="px-2 py-1.5 font-medium">
                  {line.label}
                  {line.detail ? (
                    <p className="mt-0.5 text-[10px] font-normal leading-snug text-muted-foreground">
                      {line.detail}
                    </p>
                  ) : null}
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums">
                  {formatCommissionBase(line)}
                </td>
                <td className="px-2 py-1.5 text-right text-[11px] text-muted-foreground">
                  {line.rateNote}
                </td>
                <td className="px-2 py-1.5 text-right font-bold tabular-nums text-primary">
                  {formatVnd(Math.round(line.amount))}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border bg-lavender-soft/40">
              <td className="px-2 py-1.5 font-semibold" colSpan={3}>
                Tổng
              </td>
              <td className="px-2 py-1.5 text-right font-bold tabular-nums text-primary">
                {formatVnd(Math.round(row.total))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

export function EmployeeDetailDialog2027({
  row,
  reportDate,
  open,
  onOpenChange,
}: {
  row: EmployeeSummaryRow | null;
  reportDate: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const commissionConfig = useReport2027Store((s) => s.commissionConfig);
  const sales = useReport2027Store((s) => s.sales);
  const tranBaoConfig = useReport2027Store((s) => s.tranBaoConfig);

  if (!row) return null;

  const tbRows = sales.filter((r) => matchesTranBao(r, tranBaoConfig));
  const tb =
    tbRows.length > 0
      ? computeTranBaoCommission2027(tbRows, {
          asOfDate: reportDate,
          mode: commissionConfig.tranBaoMonthMode ?? "tiered",
        })
      : null;
  const commission = buildTvvCommission2027(row, commissionConfig, tb);
  const totalSlKh = ALL_GROUP_IDS.reduce((s, id) => s + row.groups[id].slKh, 0);
  const totalTargetSlKh = ALL_GROUP_IDS.reduce((s, id) => s + row.groups[id].targetSlKh, 0);
  const totalSlPayroll = ALL_GROUP_IDS.reduce((s, id) => s + row.groups[id].slPayroll, 0);
  const totalTargetSlPayroll = ALL_GROUP_IDS.reduce(
    (s, id) => s + row.groups[id].targetSlPayroll,
    0,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{row.name}</DialogTitle>
          <DialogDescription>
            {row.code ? `${row.code} · ` : ""}
            Tiến độ chỉ tiêu lũy kế đến {formatDateVi(reportDate)}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border/60 bg-lavender-soft/30 px-4 py-3">
              <ProgressBar
                label="Doanh thu kế hoạch"
                actual={row.totalRevenue}
                target={row.totalTargetRevenue}
                pct={row.pctRevenue}
                tone="primary"
                footnote={
                  row.projectedPctRevenue != null
                    ? `% dự kiến ${formatPctVi(row.projectedPctRevenue)} · còn ${formatVnd(row.remainingRevenue)}`
                    : undefined
                }
              />
            </div>
            <div className="rounded-2xl border border-border/60 bg-coral-soft/20 px-4 py-3">
              <ProgressBar
                label="Sản lượng KH"
                actual={totalSlKh}
                target={totalTargetSlKh}
                pct={totalTargetSlKh > 0 ? totalSlKh / totalTargetSlKh : null}
                tone="coral"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-muted/40 px-3 py-2.5">
              <p className="text-xs text-muted-foreground">Còn thiếu doanh thu</p>
              <p className="mt-0.5 font-semibold tabular-nums text-primary">
                {row.totalTargetRevenue > 0 ? formatVnd(row.remainingRevenue) : "—"}
              </p>
            </div>
            <div className="rounded-xl bg-muted/40 px-3 py-2.5">
              <p className="text-xs text-muted-foreground">SL TL / KH tháng</p>
              <p className="mt-0.5 font-semibold tabular-nums text-coral">
                {formatNumber(totalSlPayroll)}
                {totalTargetSlPayroll > 0 ? ` / ${formatNumber(totalTargetSlPayroll)}` : ""}
              </p>
            </div>
          </div>

          <section>
            <p className="mb-2 text-sm font-semibold">Theo nhóm hàng</p>
            <div className="overflow-auto rounded-xl border border-border/60">
              <table className="w-full min-w-[640px] border-collapse text-xs">
                <thead>
                  <tr className="bg-lavender-soft/50 text-left text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Nhóm</th>
                    <th className="px-3 py-2 text-right font-medium">DT thực / KH</th>
                    <th className="px-3 py-2 text-right font-medium">% DT</th>
                    <th className="px-3 py-2 text-right font-medium">SL KH thực / KH</th>
                    <th className="px-3 py-2 text-right font-medium">% SL</th>
                  </tr>
                </thead>
                <tbody>
                  {ALL_GROUP_IDS.map((id) => {
                    const g = row.groups[id];
                    const weak =
                      (g.pctRevenue != null && g.pctRevenue < 0.7) ||
                      (g.pctSlKh != null && g.pctSlKh < 0.7);
                    return (
                      <tr
                        key={id}
                        className={cn(
                          "border-t border-border/40",
                          weak && "bg-coral-soft/30",
                          id === "tran-bao" && "bg-coral-soft/15",
                        )}
                      >
                        <td className="px-3 py-2 font-medium">{GROUP_LABELS[id]}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          <span className="font-bold">{formatVnd(g.revenue)}</span>
                          <span className="text-muted-foreground"> / {formatVnd(g.targetRevenue)}</span>
                        </td>
                        <td
                          className={cn(
                            "px-3 py-2 text-right font-bold tabular-nums",
                            (g.pctRevenue ?? 0) >= 1 ? "text-success" : "text-primary",
                          )}
                        >
                          {formatPctVi(g.pctRevenue)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          <span className="font-bold">{formatNumber(g.slKh)}</span>
                          <span className="text-muted-foreground"> / {formatNumber(g.targetSlKh)}</span>
                        </td>
                        <td
                          className={cn(
                            "px-3 py-2 text-right font-bold tabular-nums",
                            (g.pctSlKh ?? 0) >= 1 ? "text-success" : "text-coral",
                          )}
                        >
                          {formatPctVi(g.pctSlKh)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <EmployeeCommissionSection row={commission} />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
