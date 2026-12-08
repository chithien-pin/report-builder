"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";

import {
  ALL_GROUP_IDS,
  type EmployeeSummaryRow,
} from "@/lib/report2027/types";
import { cn, formatMillionTrShort, formatNumber, formatPctVi } from "@/lib/utils";

import { EmployeeDetailDialog2027 } from "./employee-detail-dialog";
import { SectionHeader } from "./progress";

export function EmployeeTable({
  rows,
  reportDate,
}: {
  rows: EmployeeSummaryRow[];
  reportDate: string;
}) {
  const [selected, setSelected] = useState<EmployeeSummaryRow | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const storeRevenue = useMemo(
    () => rows.reduce((sum, row) => sum + row.totalRevenue, 0),
    [rows],
  );

  function openDetail(row: EmployeeSummaryRow) {
    setSelected(row);
    setDialogOpen(true);
  }

  return (
    <>
      <div className="soft-card mb-5 overflow-hidden">
        <SectionHeader
          title="Hiệu suất tư vấn viên"
          badge={`${rows.length} TVV`}
          description="Lũy kế tháng · bấm nhân viên để xem chi tiết nhóm và hoa hồng dự kiến"
        />

        <div className="overflow-auto px-2 pb-2 pt-2">
          <div className="overflow-auto rounded-xl border border-border/60">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="bg-lavender-soft/50 text-left text-xs text-muted-foreground">
                  <th className="px-3 py-2.5 font-medium">Nhân viên</th>
                  <th className="px-3 py-2.5 text-right font-medium">Doanh thu / KH</th>
                  <th className="px-3 py-2.5 text-right font-medium">% CT</th>
                  <th className="px-3 py-2.5 text-right font-medium">Tỉ trọng</th>
                  <th className="px-3 py-2.5 text-right font-medium">SL KH</th>
                  <th className="px-3 py-2.5 text-right font-medium">Còn lại</th>
                  <th className="px-3 py-2.5 text-right font-medium">% DK</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const emphasize = idx < 3;
                  const good = (row.pctRevenue ?? 0) >= 1;
                  const low = row.pctRevenue != null && row.pctRevenue < 0.8;
                  const weak = row.pctRevenue != null && row.pctRevenue < 0.7;
                  const share =
                    storeRevenue > 0 ? row.totalRevenue / storeRevenue : null;
                  const slKh = ALL_GROUP_IDS.reduce(
                    (sum, id) => sum + row.groups[id].slKh,
                    0,
                  );

                  return (
                    <tr
                      key={row.code || row.name}
                      className={cn(
                        "cursor-pointer border-t border-border/40 transition-colors hover:bg-lavender-soft/50",
                        weak && "bg-coral-soft/30",
                        !weak && idx % 2 === 1 && "bg-lavender-soft/30",
                      )}
                      onClick={() => openDetail(row)}
                    >
                      <td className={cn("px-3 py-2.5", emphasize && "font-bold")}>
                        <p className="leading-snug">{row.name}</p>
                        {row.code ? (
                          <p className="text-xs font-normal text-muted-foreground">
                            {row.code}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        <span className={cn("font-bold", emphasize && "text-foreground")}>
                          {formatMillionTrShort(row.totalRevenue)}
                        </span>
                        <span className="text-muted-foreground">
                          {" "}
                          / {formatMillionTrShort(row.totalTargetRevenue)}
                        </span>
                      </td>
                      <td
                        className={cn(
                          "px-3 py-2.5 text-right font-bold tabular-nums",
                          good ? "text-success" : low ? "text-coral" : "text-primary",
                        )}
                      >
                        {formatPctVi(row.pctRevenue)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium tabular-nums">
                        {formatPctVi(share)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                        {formatNumber(slKh)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatMillionTrShort(row.remainingRevenue)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatPctVi(row.projectedPctRevenue)}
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
