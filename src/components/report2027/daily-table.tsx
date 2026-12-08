"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

import { buildDayDetail2027, type DayDetail2027 } from "@/lib/report2027/detail";
import type {
  DailyRow2027,
  SalesRow2027,
  TranBaoConfig,
  VisitorGroupCounts2027,
} from "@/lib/report2027/types";
import { CORE_GROUP_IDS, GROUP_LABELS } from "@/lib/report2027/types";
import { cn, formatMillionTrShort, formatNumber } from "@/lib/utils";

import { DayDetailDialog } from "./day-detail-dialog";

function formatDateVi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function DailyTable({
  rows,
  reportDate,
  sales,
  tranBaoConfig,
  visitorCounts,
  visitorGroups,
  onSaveVisitorDay,
}: {
  rows: DailyRow2027[];
  reportDate: string;
  sales: SalesRow2027[];
  tranBaoConfig: TranBaoConfig;
  visitorCounts: Record<string, number>;
  visitorGroups: Record<string, VisitorGroupCounts2027>;
  onSaveVisitorDay: (
    date: string,
    count: number | null,
    groups: VisitorGroupCounts2027 | null,
  ) => Promise<void>;
}) {
  const missingVisitors = rows.filter((row) => row.visitors == null).length;
  const [open, setOpen] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const byDate = useMemo(() => new Map(rows.map((r) => [r.date, r])), [rows]);

  const detail: DayDetail2027 | null = useMemo(() => {
    if (!selectedDate) return null;
    return buildDayDetail2027({
      date: selectedDate,
      dailyRow: byDate.get(selectedDate) ?? null,
      sales,
      tranBaoConfig,
    });
  }, [selectedDate, byDate, sales, tranBaoConfig]);

  function openDay(date: string) {
    setSelectedDate(date);
    setDialogOpen(true);
  }

  return (
    <>
      <div className="soft-card mb-5 overflow-hidden">
        <button
          type="button"
          className="flex w-full cursor-pointer items-center gap-2 border-b border-border/60 px-5 py-4 text-left transition-colors hover:bg-lavender-soft/40"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="h-5 w-1 shrink-0 rounded-full bg-primary" />
          <h2 className="text-base font-bold">Tất cả ngày</h2>
          <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-xs font-medium text-primary">
            {rows.length} ngày
          </span>
          {missingVisitors > 0 && (
            <span className="rounded-full bg-coral-soft px-2.5 py-0.5 text-xs font-medium text-coral">
              Thiếu khách {missingVisitors} ngày
            </span>
          )}
          <ChevronDown
            className={cn(
              "ml-auto h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>

        {open && (
          <div className="overflow-auto">
            <p className="border-b border-border/40 px-5 py-2 text-xs text-muted-foreground">
              Bấm vào ngày để xem chi tiết popup
            </p>
            <table className="min-w-[900px] w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3.5 font-medium">Ngày</th>
                  <th className="px-3 py-3.5 text-right font-medium">Doanh thu</th>
                  <th className="px-3 py-3.5 text-right font-medium">SL</th>
                  <th className="px-3 py-3.5 text-right font-medium">HĐ</th>
                  <th className="px-3 py-3.5 text-right font-medium">Khách</th>
                  {CORE_GROUP_IDS.map((id) => (
                    <th key={id} className="px-3 py-3.5 text-right font-medium">
                      {GROUP_LABELS[id]}
                    </th>
                  ))}
                  <th className="px-3 py-3.5 text-right font-medium">Trân Bảo</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const active = row.date === reportDate;
                  return (
                    <tr
                      key={row.date}
                      className={cn(
                        "cursor-pointer border-b border-border/40 transition-colors hover:bg-lavender-soft/50",
                        active && "bg-lavender-soft/40",
                      )}
                      onClick={() => openDay(row.date)}
                    >
                      <td className="px-4 py-2.5 font-medium tabular-nums">
                        {formatDateVi(row.date)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-medium">
                        {formatMillionTrShort(row.revenue)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatNumber(row.slKh)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatNumber(row.invoices)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {row.visitors != null ? formatNumber(row.visitors) : "—"}
                      </td>
                      {CORE_GROUP_IDS.map((id) => (
                        <td
                          key={id}
                          className="px-3 py-2.5 text-right tabular-nums text-muted-foreground"
                        >
                          {formatMillionTrShort(row.byGroup[id].revenue)}
                        </td>
                      ))}
                      <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                        {formatMillionTrShort(row.byGroup["tran-bao"].revenue)}
                      </td>
                      <td className="px-2 py-2.5 text-muted-foreground">
                        <ChevronRight className="h-4 w-4" aria-hidden />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DayDetailDialog
        detail={detail}
        open={dialogOpen}
        visitorCount={selectedDate ? (visitorCounts[selectedDate] ?? null) : null}
        visitorGroups={selectedDate ? (visitorGroups[selectedDate] ?? null) : null}
        onSaveVisitorDay={async (count, groups) => {
          if (!selectedDate) return;
          await onSaveVisitorDay(selectedDate, count, groups);
        }}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) setSelectedDate(null);
        }}
      />
    </>
  );
}
