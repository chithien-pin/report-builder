"use client";

import type {
  CommissionForecast2027,
  CommissionPerson2027,
} from "@/lib/report2027/commission";
import { cn, formatNumber, formatVnd } from "@/lib/utils";

function formatDateVi(iso: string): string {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function formatHh(value: number): string {
  if (!value) return "—";
  return formatNumber(Math.round(value));
}

const COLS = [
  { key: "vang-tt", short: "Tích trữ" },
  { key: "bac-tt", short: "Bạc" },
  { key: "vang-ta", short: "Vàng ta" },
  { key: "y-bst", short: "Ý+BST" },
  { key: "vang-tay", short: "Tây" },
  { key: "hon-hop", short: "Hỗn hợp" },
  { key: "tran-bao", short: "Trân Bảo" },
] as const;

function PersonTable({
  rows,
  emptyHint,
}: {
  rows: CommissionPerson2027[];
  emptyHint: string;
}) {
  if (rows.length === 0) {
    return <p className="px-3 py-3 text-xs text-muted-foreground">{emptyHint}</p>;
  }

  return (
    <div className="overflow-auto rounded-xl border border-border/60">
      <table className="w-full min-w-[640px] border-collapse text-xs">
        <thead>
          <tr className="bg-lavender-soft/50 text-left text-[11px] text-muted-foreground">
            <th className="whitespace-nowrap px-2 py-1.5 font-medium">NV</th>
            {COLS.map((c) => (
              <th key={c.key} className="whitespace-nowrap px-2 py-1.5 text-right font-medium">
                {c.short}
              </th>
            ))}
            <th className="whitespace-nowrap px-2 py-1.5 text-right font-medium">Tổng</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => {
            const byKey = Object.fromEntries(row.lines.map((l) => [l.key, l]));
            return (
              <tr
                key={`${row.role}-${row.code || row.name}`}
                className={cn(
                  "border-t border-border/40",
                  idx % 2 === 1 && "bg-lavender-soft/30",
                )}
              >
                <td className="max-w-[10rem] px-2 py-1.5 font-medium" title={row.name}>
                  <p className="truncate">{row.name}</p>
                  {row.note ? (
                    <p className="mt-0.5 text-[10px] font-normal text-muted-foreground">
                      {row.note}
                    </p>
                  ) : null}
                </td>
                {COLS.map((c) => (
                  <td key={c.key} className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">
                    {formatHh(byKey[c.key]?.amount ?? 0)}
                  </td>
                ))}
                <td className="whitespace-nowrap px-2 py-1.5 text-right font-bold tabular-nums text-primary">
                  {formatHh(row.total)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function CommissionForecastCard2027({
  data,
  onOpenConfig,
}: {
  data: CommissionForecast2027;
  onOpenConfig?: () => void;
}) {
  return (
    <div className="soft-card mb-5 overflow-hidden">
      <div className="border-b border-border/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-primary" />
          <h2 className="text-sm font-bold">Hoa hồng tạm tính</h2>
          {data.asOfDate ? (
            <span className="rounded-full bg-lavender-soft px-2 py-0.5 text-[11px] font-medium text-primary">
              Đến {formatDateVi(data.asOfDate)}
            </span>
          ) : null}
          <p className="ml-auto text-xs font-bold tabular-nums text-primary">
            Tổng {formatHh(data.grandTotal)} đ
          </p>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Tờ trình T8/2026 · Trân Bảo Excel (
          {data.tranBaoMode === "first" ? "tháng đầu" : "tháng bậc"})
          {onOpenConfig ? (
            <>
              {" · "}
              <button
                type="button"
                className="cursor-pointer font-medium text-primary underline"
                onClick={onOpenConfig}
              >
                Cấp shop / CHT / đơn giá
              </button>
            </>
          ) : null}
        </p>
      </div>

      <div className="space-y-3 px-2 pb-2 pt-1.5">
        <div>
          <p className="mb-1.5 px-1 text-xs font-semibold">Tư vấn viên</p>
          <PersonTable rows={data.people} emptyHint="Chưa có dữ liệu tư vấn viên." />
        </div>

        <div>
          <p className="mb-1.5 px-1 text-xs font-semibold">Cửa hàng trưởng</p>
          {data.cht ? (
            <PersonTable rows={[data.cht]} emptyHint="" />
          ) : (
            <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-3 py-3">
              <p className="text-xs text-muted-foreground">
                Chưa nhập tên CHT — mở cấu hình để bổ sung.
                {onOpenConfig ? (
                  <>
                    {" "}
                    <button
                      type="button"
                      className="cursor-pointer font-medium text-primary underline"
                      onClick={onOpenConfig}
                    >
                      Nhập CHT
                    </button>
                  </>
                ) : null}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Hoa hồng CHT tính trên tổng cửa hàng theo đơn giá tờ trình.
              </p>
            </div>
          )}
        </div>

        {data.cht ? (
          <p className="px-1 text-[11px] text-muted-foreground">
            CHT {formatVnd(Math.round(data.cht.total))} · TVV{" "}
            {formatVnd(Math.round(data.grandTotal - data.cht.total))}
          </p>
        ) : null}
      </div>
    </div>
  );
}
