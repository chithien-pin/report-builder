"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { GroupDetail2027 } from "@/lib/report2027/detail";
import { cn, formatMillionTrShort, formatNumber, formatPctVi, formatVnd } from "@/lib/utils";

import { ProgressBar } from "./progress";

function formatDateVi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function GroupDetailDialog2027({
  detail,
  reportDate,
  open,
  onOpenChange,
}: {
  detail: GroupDetail2027 | null;
  reportDate: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!detail) return null;
  const { row } = detail;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{row.label}</DialogTitle>
          <DialogDescription>
            Chi tiết nhóm hàng · lũy kế đến {formatDateVi(reportDate)}
            {row.share != null ? ` · đóng góp ${formatPctVi(row.share)}` : ""}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border/60 bg-lavender-soft/30 px-4 py-3">
              <ProgressBar
                label="Doanh thu"
                actual={row.revenue.actualMtd}
                target={row.revenue.targetMonth}
                pct={row.revenue.pctMonth}
                tone="primary"
                footnote={`Ngày: ${formatNumber(row.revenue.actualDay)} / ${formatNumber(row.revenue.targetDay)}`}
              />
            </div>
            <div className="rounded-2xl border border-border/60 bg-coral-soft/20 px-4 py-3">
              <ProgressBar
                label="Sản lượng KH"
                actual={row.slKh.actualMtd}
                target={row.slKh.targetMonth}
                pct={row.slKh.pctMonth}
                tone="coral"
                footnote={`Ngày: ${formatNumber(row.slKh.actualDay)} / ${formatNumber(row.slKh.targetDay)}`}
              />
            </div>
          </div>

          <section>
            <p className="mb-2 text-sm font-semibold">Tư vấn viên trong nhóm</p>
            {detail.employees.length === 0 ? (
              <p className="rounded-xl bg-lavender-soft/40 px-4 py-3 text-sm text-muted-foreground">
                Chưa có phát sinh / chỉ tiêu TVV cho nhóm này.
              </p>
            ) : (
              <div className="overflow-auto rounded-xl border border-border/60">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="bg-lavender-soft text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2.5 font-medium">Nhân viên</th>
                      <th className="px-3 py-2.5 text-right font-medium">Doanh thu</th>
                      <th className="px-3 py-2.5 text-right font-medium">% CT</th>
                      <th className="px-3 py-2.5 text-right font-medium">SL KH</th>
                      <th className="px-3 py-2.5 text-right font-medium">SL TL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.employees.map((e, idx) => {
                      const good = (e.pctRevenue ?? 0) >= 1;
                      const low = e.pctRevenue != null && e.pctRevenue < 0.8;
                      return (
                        <tr
                          key={e.code || e.name}
                          className={cn(
                            "border-t border-border/40",
                            idx % 2 === 1 && "bg-lavender-soft/30",
                          )}
                        >
                          <td className="px-3 py-2">
                            <p className="font-medium">{e.name}</p>
                            {e.code ? (
                              <p className="text-xs text-muted-foreground">{e.code}</p>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            <span className="font-medium">{formatMillionTrShort(e.revenue)}</span>
                            <span className="text-xs text-muted-foreground">
                              {" "}
                              / {formatMillionTrShort(e.targetRevenue)}
                            </span>
                          </td>
                          <td
                            className={cn(
                              "px-3 py-2 text-right font-medium tabular-nums",
                              good ? "text-success" : low ? "text-coral" : "text-primary",
                            )}
                          >
                            {formatPctVi(e.pctRevenue)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">{formatNumber(e.slKh)}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                            {formatNumber(e.slPayroll)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <p className="mb-2 text-sm font-semibold">Theo ngày</p>
            <div className="overflow-auto rounded-xl border border-border/60">
              <table className="w-full min-w-[420px] border-collapse text-sm">
                <thead>
                  <tr className="bg-lavender-soft text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2.5 font-medium">Ngày</th>
                    <th className="px-3 py-2.5 text-right font-medium">Doanh thu</th>
                    <th className="px-3 py-2.5 text-right font-medium">SL KH</th>
                    <th className="px-3 py-2.5 text-right font-medium">SL TL</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.daily.map((d, idx) => (
                    <tr
                      key={d.date}
                      className={cn(
                        "border-t border-border/40",
                        idx % 2 === 1 && "bg-lavender-soft/30",
                        d.date === reportDate && "bg-lavender-soft/70",
                      )}
                    >
                      <td className="px-3 py-2 font-medium tabular-nums">
                        {formatDateVi(d.date)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums font-medium">
                        {formatMillionTrShort(d.revenue)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(d.slKh)}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                        {formatNumber(d.slPayroll)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {detail.products.length > 0 ? (
            <section>
              <p className="mb-2 text-sm font-semibold">Top sản phẩm nhóm</p>
              <div className="overflow-auto rounded-xl border border-border/60">
                <table className="w-full min-w-[480px] border-collapse text-sm">
                  <thead>
                    <tr className="bg-lavender-soft text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2.5 font-medium">Sản phẩm</th>
                      <th className="px-3 py-2.5 text-right font-medium">SL</th>
                      <th className="px-3 py-2.5 text-right font-medium">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.products.map((p, idx) => (
                      <tr
                        key={p.productCode || p.productName}
                        className={cn(
                          "border-t border-border/40",
                          idx % 2 === 1 && "bg-lavender-soft/30",
                        )}
                      >
                        <td className="px-3 py-2">
                          <p className="font-medium">{p.productName || p.productCode}</p>
                          <p className="text-xs text-muted-foreground">{p.productCode}</p>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatNumber(p.quantity)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">
                          {formatVnd(p.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
