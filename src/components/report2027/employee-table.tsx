"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";

import {
  CORE_GROUP_IDS,
  GROUP_LABELS,
  type EmployeeSummaryRow,
  type GroupId,
} from "@/lib/report2027/types";
import { cn, formatMillionTrShort, formatNumber, formatPctVi, formatVnd } from "@/lib/utils";

import { EmployeeDetailDialog2027 } from "./employee-detail-dialog";
import { MiniProgress, SectionHeader } from "./progress";

/** SL: tích trữ + vàng ta · DT: các nhóm còn lại (không gồm Trân Bảo). */
const EMPLOYEE_TABLE_GROUPS: GroupId[] = [...CORE_GROUP_IDS];

const SL_GROUPS = new Set<GroupId>(["vang-tt", "bac-tt", "vang-ta"]);

const GROUP_SHORT: Record<GroupId, string> = {
  "vang-tt": "Vàng TT",
  "bac-tt": "Bạc TT",
  "vang-ta": "Vàng ta",
  "y-bst": "Ý+BST",
  "vang-tay": "Tây",
  "hon-hop": "Hỗn hợp",
  "tran-bao": "Trân Bảo",
};

function isSlGroup(id: GroupId): boolean {
  return SL_GROUPS.has(id);
}

export function EmployeeTable({
  rows,
  reportDate,
}: {
  rows: EmployeeSummaryRow[];
  reportDate: string;
}) {
  const [selected, setSelected] = useState<EmployeeSummaryRow | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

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
          description="Vàng/Bạc TT + vàng ta: SL · nhóm còn lại: DT · bấm hàng xem chi tiết"
        />

        <div className="overflow-auto px-2 pb-2 pt-2">
          <div className="overflow-auto rounded-xl border border-border/60">
            <table className="w-full min-w-[860px] border-collapse text-xs">
              <thead>
                <tr className="bg-lavender-soft/50 text-left text-[11px] text-muted-foreground">
                  <th className="sticky left-0 z-10 bg-lavender-soft/95 px-2.5 py-2 font-medium backdrop-blur">
                    Nhân viên
                  </th>
                  {EMPLOYEE_TABLE_GROUPS.map((id) => (
                    <th
                      key={id}
                      className="min-w-[7rem] px-2 py-2 text-center font-medium"
                      title={`${GROUP_LABELS[id]} · ${isSlGroup(id) ? "Sản lượng" : "Doanh thu"}`}
                    >
                      <span className="block">{GROUP_SHORT[id]}</span>
                      <span className="mt-0.5 block text-[9px] font-normal uppercase tracking-wide">
                        {isSlGroup(id) ? "SL" : "DT"}
                      </span>
                    </th>
                  ))}
                  <th className="w-7" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const weak = row.pctRevenue != null && row.pctRevenue < 0.7;
                  return (
                    <tr
                      key={row.code || row.name}
                      className={cn(
                        "cursor-pointer border-t border-border/40 transition-colors hover:bg-lavender-soft/40",
                        weak && "bg-coral-soft/25",
                        !weak && idx % 2 === 1 && "bg-lavender-soft/20",
                      )}
                      onClick={() => openDetail(row)}
                    >
                      <td
                        className={cn(
                          "sticky left-0 z-10 px-2.5 py-1.5 backdrop-blur",
                          weak
                            ? "bg-coral-soft/40"
                            : idx % 2 === 1
                              ? "bg-lavender-soft/90"
                              : "bg-card/95",
                        )}
                      >
                        <p className="max-w-[8.5rem] truncate text-[12px] font-semibold leading-tight">
                          {row.name}
                        </p>
                        {row.code ? (
                          <p className="text-[10px] text-muted-foreground">{row.code}</p>
                        ) : null}
                      </td>
                      {EMPLOYEE_TABLE_GROUPS.map((id) => (
                        <td key={id} className="px-1.5 py-1.5 align-middle">
                          <GroupCell groupId={id} row={row} />
                        </td>
                      ))}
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

function GroupCell({
  groupId,
  row,
}: {
  groupId: GroupId;
  row: EmployeeSummaryRow;
}) {
  const g = row.groups[groupId];
  const showSl = isSlGroup(groupId);

  if (showSl) {
    const good = (g.pctSlKh ?? 0) >= 1;
    const tip = `${GROUP_LABELS[groupId]}\nSL ${formatNumber(g.slKh)} / ${formatNumber(g.targetSlKh)} (${formatPctVi(g.pctSlKh)})`;
    return (
      <div className="space-y-0.5" title={tip}>
        <p className="text-center tabular-nums leading-tight">
          <span className="font-bold text-foreground">{formatNumber(g.slKh)}</span>
          <span className="text-muted-foreground"> / {formatNumber(g.targetSlKh)}</span>
        </p>
        <p
          className={cn(
            "text-center text-[11px] font-bold tabular-nums",
            good ? "text-success" : "text-coral",
          )}
        >
          {formatPctVi(g.pctSlKh)}
        </p>
        <MiniProgress pct={g.pctSlKh} tone="coral" />
      </div>
    );
  }

  const good = (g.pctRevenue ?? 0) >= 1;
  const tip = `${GROUP_LABELS[groupId]}\nDT ${formatVnd(g.revenue)} / ${formatVnd(g.targetRevenue)} (${formatPctVi(g.pctRevenue)})`;
  return (
    <div className="space-y-0.5" title={tip}>
      <p className="text-center tabular-nums leading-tight">
        <span className="font-bold text-foreground">{formatMillionTrShort(g.revenue)}</span>
        <span className="text-muted-foreground"> / {formatMillionTrShort(g.targetRevenue)}</span>
      </p>
      <p
        className={cn(
          "text-center text-[11px] font-bold tabular-nums",
          good ? "text-success" : "text-primary",
        )}
      >
        {formatPctVi(g.pctRevenue)}
      </p>
      <MiniProgress pct={g.pctRevenue} tone="primary" />
    </div>
  );
}
