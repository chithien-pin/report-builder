"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import type { DailyRow2027 } from "@/lib/report2027/types";
import { CORE_GROUP_IDS, GROUP_LABELS } from "@/lib/report2027/types";
import { cn, formatMillionTrShort, formatNumber } from "@/lib/utils";

function formatDateVi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function DailyTable({
  rows,
  selectedDate,
  onSelectDate,
}: {
  rows: DailyRow2027[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}) {
  const missingVisitors = rows.filter((row) => row.visitors == null).length;
  const [open, setOpen] = useState(true);

  return (
    <div className="soft-card mb-5 overflow-hidden">
      <button
        type="button"
        className="flex w-full items-center gap-2 border-b border-border/60 px-5 py-4 text-left transition-colors hover:bg-lavender-soft/40"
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
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const active = row.date === selectedDate;
                return (
                  <tr
                    key={row.date}
                    className={cn(
                      "cursor-pointer border-b border-border/40 transition-colors hover:bg-lavender-soft/50",
                      active && "bg-lavender-soft/70",
                    )}
                    onClick={() => onSelectDate(row.date)}
                  >
                    <td className="px-4 py-2.5 font-medium tabular-nums">
                      {formatDateVi(row.date)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-medium">
                      {formatMillionTrShort(row.revenue)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.slKh)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.invoices)}</td>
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
