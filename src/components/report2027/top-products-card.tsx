"use client";

import { useMemo, useState } from "react";

import {
  ALL_GROUP_IDS,
  GROUP_LABELS,
  type GroupId,
  type TopProductRow,
} from "@/lib/report2027/types";
import { cn, formatMillionTrShort, formatNumber } from "@/lib/utils";

import { SectionHeader } from "./progress";

export function TopProductsCard({ rows }: { rows: TopProductRow[] }) {
  const [filter, setFilter] = useState<GroupId | "all">("all");

  const filtered = useMemo(
    () => (filter === "all" ? rows : rows.filter((r) => r.groupId === filter)),
    [rows, filter],
  );

  return (
    <div className="soft-card mb-5 overflow-hidden">
      <SectionHeader
        title="Top sản phẩm"
        badge={`${Math.min(filtered.length, 25)} SP`}
        description="Xếp theo doanh thu lũy kế"
      />

      <div className="flex max-w-full flex-wrap gap-1 border-b border-border/40 px-5 py-3">
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")} label="Tất cả" />
        {ALL_GROUP_IDS.map((id) => (
          <FilterChip
            key={id}
            active={filter === id}
            onClick={() => setFilter(id)}
            label={GROUP_LABELS[id]}
          />
        ))}
      </div>

      <div className="overflow-auto px-2 pt-2">
        <table className="min-w-[640px] w-full border-collapse text-sm">
          <thead>
            <tr className="bg-lavender-soft text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2.5 font-medium">#</th>
              <th className="px-3 py-2.5 font-medium">Sản phẩm</th>
              <th className="px-3 py-2.5 font-medium">Nhóm</th>
              <th className="px-3 py-2.5 text-right font-medium">SL</th>
              <th className="px-3 py-2.5 text-right font-medium">Doanh thu</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 25).map((row, idx) => {
              const emphasize = idx < 3;
              return (
                <tr
                  key={`${row.groupId}-${row.productCode}-${idx}`}
                  className={cn(
                    "border-b border-border/40",
                    idx % 2 === 1 && "bg-lavender-soft/30",
                  )}
                >
                  <td className="px-3 py-2.5 text-muted-foreground">{idx + 1}</td>
                  <td className={cn("px-3 py-2.5", emphasize && "font-bold")}>
                    <p>{row.productName}</p>
                    {row.productCode ? (
                      <p className="text-xs font-normal text-muted-foreground">{row.productCode}</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">{GROUP_LABELS[row.groupId]}</td>
                  <td
                    className={cn(
                      "px-3 py-2.5 text-right tabular-nums",
                      emphasize && "font-bold",
                    )}
                  >
                    {formatNumber(row.quantity)}
                  </td>
                  <td
                    className={cn(
                      "px-3 py-2.5 text-right tabular-nums",
                      emphasize && "font-bold text-primary",
                    )}
                  >
                    {formatMillionTrShort(row.revenue)}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  Không có sản phẩm
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors",
        active
          ? "bg-lavender-soft font-semibold text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}
