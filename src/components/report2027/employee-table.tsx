"use client";

import { useState } from "react";

import {
  ALL_GROUP_IDS,
  GROUP_LABELS,
  type EmployeeSummaryRow,
  type GroupId,
} from "@/lib/report2027/types";
import { cn, formatMillionTrShort, formatNumber, formatPctVi } from "@/lib/utils";

import { SectionHeader } from "./progress";

type MetricView = "revenue" | "slKh" | "slPayroll";

export function EmployeeTable({ rows }: { rows: EmployeeSummaryRow[] }) {
  const [metric, setMetric] = useState<MetricView>("revenue");

  return (
    <div className="soft-card mb-5 overflow-hidden">
      <SectionHeader
        title="Hiệu suất tư vấn viên"
        badge={`${rows.length} TVV`}
        description="So khớp theo mã NV · Lũy kế đến ngày báo cáo · bật Doanh thu / SL KH / SL TL"
      />

      <div className="flex flex-wrap gap-1 border-b border-border/40 px-5 py-3">
        {(
          [
            ["revenue", "Doanh thu"],
            ["slKh", "SL KH"],
            ["slPayroll", "SL TL"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              metric === key
                ? "bg-lavender-soft font-semibold text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            onClick={() => setMetric(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-auto px-2 pt-2">
        <table className="min-w-[1100px] w-full border-collapse text-sm">
          <thead>
            <tr className="bg-lavender-soft text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2.5 font-medium">Nhân viên</th>
              {ALL_GROUP_IDS.map((id) => (
                <th key={id} className="px-3 py-2.5 text-right font-medium">
                  {GROUP_LABELS[id]}
                </th>
              ))}
              <th className="px-3 py-2.5 text-right font-medium">Tổng DT</th>
              <th className="px-3 py-2.5 text-right font-medium">% CT</th>
              <th className="px-3 py-2.5 text-right font-medium">Còn lại</th>
              <th className="px-3 py-2.5 text-right font-medium">% DK</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const emphasize = idx < 3;
              const good = (row.pctRevenue ?? 0) >= 1;
              const low = row.pctRevenue != null && row.pctRevenue < 0.8;
              return (
                <tr
                  key={row.code || row.name}
                  className={cn(
                    "border-b border-border/40 transition-colors",
                    idx % 2 === 1 && "bg-lavender-soft/30",
                  )}
                >
                  <td className={cn("px-3 py-2.5", emphasize && "font-bold")}>
                    <p>{row.name}</p>
                    {row.code ? (
                      <p className="text-xs font-normal text-muted-foreground">{row.code}</p>
                    ) : null}
                  </td>
                  {ALL_GROUP_IDS.map((id) => (
                    <td
                      key={id}
                      className={cn(
                        "px-3 py-2.5 text-right tabular-nums",
                        emphasize && "font-bold",
                      )}
                    >
                      <Cell groupId={id} row={row} metric={metric} />
                    </td>
                  ))}
                  <td
                    className={cn(
                      "px-3 py-2.5 text-right tabular-nums",
                      emphasize && "font-bold",
                    )}
                  >
                    {formatMillionTrShort(row.totalRevenue)}
                  </td>
                  <td
                    className={cn(
                      "px-3 py-2.5 text-right tabular-nums font-medium",
                      good ? "text-success" : low ? "text-coral" : "text-primary",
                    )}
                  >
                    {formatPctVi(row.pctRevenue)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatMillionTrShort(row.remainingRevenue)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatPctVi(row.projectedPctRevenue)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Cell({
  groupId,
  row,
  metric,
}: {
  groupId: GroupId;
  row: EmployeeSummaryRow;
  metric: MetricView;
}) {
  const g = row.groups[groupId];
  if (metric === "revenue") {
    return (
      <div>
        <p>{formatMillionTrShort(g.revenue)}</p>
        <p className="text-[11px] font-normal text-muted-foreground">{formatPctVi(g.pctRevenue)}</p>
      </div>
    );
  }
  if (metric === "slKh") {
    return (
      <div>
        <p>{formatNumber(g.slKh)}</p>
        <p className="text-[11px] font-normal text-muted-foreground">{formatPctVi(g.pctSlKh)}</p>
      </div>
    );
  }
  return (
    <div>
      <p>{formatNumber(g.slPayroll)}</p>
      <p className="text-[11px] font-normal text-muted-foreground">{formatPctVi(g.pctSlPayroll)}</p>
    </div>
  );
}
