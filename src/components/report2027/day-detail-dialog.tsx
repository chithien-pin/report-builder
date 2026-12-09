"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DayDetail2027 } from "@/lib/report2027/detail";
import type { VisitorGroupCounts2027 } from "@/lib/report2027/types";
import { sumVisitorGroups } from "@/lib/report2027/types";
import { cn, formatMillionTrShort, formatNumber, formatPctVi, formatVnd } from "@/lib/utils";

import { VisitorDayForm } from "./visitor-day-form";

function formatDateVi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function DayDetailDialog({
  detail,
  open,
  onOpenChange,
  visitorCount,
  visitorGroups,
  onSaveVisitorDay,
}: {
  detail: DayDetail2027 | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visitorCount: number | null;
  visitorGroups: VisitorGroupCounts2027 | null;
  onSaveVisitorDay: (
    count: number | null,
    groups: VisitorGroupCounts2027 | null,
  ) => Promise<void>;
}) {
  if (!detail) return null;

  const visitors = visitorCount ?? detail.visitors;
  const groupTotal = sumVisitorGroups(visitorGroups);
  const cr =
    visitors != null && visitors > 0 ? detail.invoices / visitors : null;
  const crGroup =
    groupTotal != null && groupTotal > 0 ? detail.invoices / groupTotal : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Chi tiết ngày {formatDateVi(detail.date)}</DialogTitle>
          <DialogDescription>
            Nhập lượt khách tại đây · xem doanh thu / SL / TVV trong ngày
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-5">
          <VisitorDayForm
            key={`${detail.date}:${visitorCount ?? ""}:${JSON.stringify(visitorGroups ?? null)}`}
            reportDate={detail.date}
            visitorCount={visitorCount}
            visitorGroups={visitorGroups}
            onSaveVisitorDay={onSaveVisitorDay}
          />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Kpi label="Doanh thu" value={formatVnd(detail.revenue)} hint={formatMillionTrShort(detail.revenue)} />
            <Kpi label="SL KH" value={formatNumber(detail.slKh)} hint="Trong ngày" />
            <Kpi label="Hóa đơn" value={formatNumber(detail.invoices)} hint="ID PT unique" />
            <Kpi
              label="Lượt khách"
              value={visitors != null ? formatNumber(visitors) : "—"}
              hint={visitors != null ? "Đã nhập" : "Chưa nhập"}
            />
            <Kpi
              label="CR"
              value={cr != null ? formatPctVi(cr) : "—"}
              hint={
                visitors != null
                  ? `${detail.invoices} HĐ / ${visitors} khách`
                  : "Cần nhập tổng khách"
              }
            />
            <Kpi
              label="CR nhóm (Cũ)"
              value={crGroup != null ? formatPctVi(crGroup) : "—"}
              hint={
                groupTotal != null
                  ? `${detail.invoices} HĐ / ${groupTotal} nhóm`
                  : "Cần nhập nhóm khách"
              }
            />
          </div>

          <section>
            <p className="mb-2 text-sm font-semibold">Theo nhóm hàng</p>
            <div className="overflow-auto rounded-xl border border-border/60">
              <table className="w-full min-w-[560px] border-collapse text-sm">
                <thead>
                  <tr className="bg-lavender-soft text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2.5 font-medium">Nhóm</th>
                    <th className="px-3 py-2.5 text-right font-medium">Doanh thu</th>
                    <th className="px-3 py-2.5 text-right font-medium">SL KH</th>
                    <th className="px-3 py-2.5 text-right font-medium">SL TL</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.groups.map((g, idx) => (
                    <tr
                      key={g.groupId}
                      className={cn(
                        "border-t border-border/40",
                        idx % 2 === 1 && "bg-lavender-soft/30",
                        g.groupId === "tran-bao" && "bg-coral-soft/20",
                      )}
                    >
                      <td className="px-3 py-2 font-medium">{g.label}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-medium">
                        {formatMillionTrShort(g.revenue)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(g.slKh)}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                        {formatNumber(g.slPayroll)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <p className="mb-2 text-sm font-semibold">Tư vấn viên trong ngày</p>
            {detail.employees.length === 0 ? (
              <p className="rounded-xl bg-lavender-soft/40 px-4 py-3 text-sm text-muted-foreground">
                Không có giao dịch trong ngày này.
              </p>
            ) : (
              <div className="overflow-auto rounded-xl border border-border/60">
                <table className="w-full min-w-[480px] border-collapse text-sm">
                  <thead>
                    <tr className="bg-lavender-soft text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2.5 font-medium">Nhân viên</th>
                      <th className="px-3 py-2.5 text-right font-medium">Doanh thu</th>
                      <th className="px-3 py-2.5 text-right font-medium">SL KH</th>
                      <th className="px-3 py-2.5 text-right font-medium">HĐ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.employees.map((e, idx) => (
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
                        <td className="px-3 py-2 text-right tabular-nums font-medium">
                          {formatMillionTrShort(e.revenue)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatNumber(e.slKh)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                          {formatNumber(e.invoices)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-lavender-soft/30 px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 truncate text-lg font-bold tabular-nums" title={value}>
        {value}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
