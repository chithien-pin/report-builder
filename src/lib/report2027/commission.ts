import {
  createDefaultCommissionConfig2027,
  type CommissionConfig2027,
  type CommissionRates2027,
} from "./commission-defaults";
import type { EmployeeSummaryRow } from "./types";

export type CommissionLineKey2027 =
  | "vang-tt"
  | "bac-tt"
  | "vang-ta"
  | "y-bst"
  | "vang-tay"
  | "tran-bao"
  | "hon-hop";

export interface CommissionLine2027 {
  key: CommissionLineKey2027;
  label: string;
  /** Cơ sở tính (chỉ hoặc VNĐ) */
  base: number;
  baseUnit: "chi" | "vnd";
  /** Override hiển thị cột Cơ sở (vd. vàng ta: chỉ + tiền công) */
  baseLabel?: string;
  amount: number;
  /** Ghi chú ngắn: đơn giá / % */
  rateNote: string;
  /** Chi tiết phụ (vd. TS vàng ta = chỉ + % tiền công) */
  detail?: string;
}

export interface CommissionPerson2027 {
  name: string;
  code: string;
  lines: CommissionLine2027[];
  total: number;
}

export interface CommissionForecast2027 {
  asOfDate: string;
  people: CommissionPerson2027[];
  grandTotal: number;
}

const LINE_ORDER: CommissionLineKey2027[] = [
  "vang-tt",
  "bac-tt",
  "vang-ta",
  "y-bst",
  "vang-tay",
  "tran-bao",
  "hon-hop",
];

const LINE_LABELS: Record<CommissionLineKey2027, string> = {
  "vang-tt": "Tích trữ (chỉ)",
  "bac-tt": "Bạc tích trữ (chỉ)",
  "vang-ta": "TS vàng ta",
  "y-bst": "TS Ý + BST",
  "vang-tay": "TS vàng Tây khác",
  "tran-bao": "Trân Bảo / KGBG",
  "hon-hop": "Hỗn hợp",
};

function pctToFactor(pct: number): number {
  return pct / 100;
}

function formatRateChi(n: number): string {
  const rounded = Math.round(n * 1000) / 1000;
  return `${rounded.toLocaleString("vi-VN")} đ/chỉ`;
}

function formatRatePct(n: number): string {
  return `${n}% DT`;
}

/** Hoa hồng TVV tạm tính theo tờ trình T8/2026 — thực đạt, chưa cổng 70% / vượt KPI. */
export function buildTvvCommission2027(
  row: EmployeeSummaryRow,
  config: CommissionConfig2027,
): CommissionPerson2027 {
  const r = config.rates;
  const g = row.groups;

  const vangTtBase = g["vang-tt"].slPayroll;
  const bacTtBase = g["bac-tt"].slPayroll;
  const vangTaSl = g["vang-ta"].slPayroll;
  const vangTaLaborFee = g["vang-ta"].laborFee;
  const vangTaSlAmount = vangTaSl * r.vangTaPerChi;
  const vangTaLabor = vangTaLaborFee * pctToFactor(r.vangTaLaborPct);
  const vangTaAmount = vangTaSlAmount + vangTaLabor;

  const yBstBase = g["y-bst"].revenue;
  const vangTayBase = g["vang-tay"].revenue;
  const tranBaoBase = g["tran-bao"].slPayroll;
  const honHopBase = g["hon-hop"].revenue;

  const byKey: Record<CommissionLineKey2027, CommissionLine2027> = {
    "vang-tt": {
      key: "vang-tt",
      label: LINE_LABELS["vang-tt"],
      base: vangTtBase,
      baseUnit: "chi",
      amount: vangTtBase * r.vangTtPerChi,
      rateNote: formatRateChi(r.vangTtPerChi),
    },
    "bac-tt": {
      key: "bac-tt",
      label: LINE_LABELS["bac-tt"],
      base: bacTtBase,
      baseUnit: "chi",
      amount: bacTtBase * r.bacTtPerChi,
      rateNote: formatRateChi(r.bacTtPerChi),
    },
    "vang-ta": {
      key: "vang-ta",
      label: LINE_LABELS["vang-ta"],
      // Tờ trình: SL chỉ × đơn giá VTT + TIEN CONG BAN × % (không dùng doanh thu)
      base: vangTaLaborFee,
      baseUnit: "vnd",
      baseLabel: `${vangTaSl.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} chỉ + ${Math.round(vangTaLaborFee).toLocaleString("vi-VN")} đ TC`,
      amount: vangTaAmount,
      rateNote: `${formatRateChi(r.vangTaPerChi)} + ${r.vangTaLaborPct}% TC`,
      detail: `SL×đơn giá ${Math.round(vangTaSlAmount).toLocaleString("vi-VN")} đ · Tiền công×${r.vangTaLaborPct}% ${Math.round(vangTaLabor).toLocaleString("vi-VN")} đ`,
    },
    "y-bst": {
      key: "y-bst",
      label: LINE_LABELS["y-bst"],
      base: yBstBase,
      baseUnit: "vnd",
      amount: yBstBase * pctToFactor(r.yBstPct),
      rateNote: formatRatePct(r.yBstPct),
    },
    "vang-tay": {
      key: "vang-tay",
      label: LINE_LABELS["vang-tay"],
      base: vangTayBase,
      baseUnit: "vnd",
      amount: vangTayBase * pctToFactor(r.vangTayPct),
      rateNote: formatRatePct(r.vangTayPct),
    },
    "tran-bao": {
      key: "tran-bao",
      label: LINE_LABELS["tran-bao"],
      base: tranBaoBase,
      baseUnit: "chi",
      amount: tranBaoBase * r.tranBaoPerChi,
      rateNote: formatRateChi(r.tranBaoPerChi),
    },
    "hon-hop": {
      key: "hon-hop",
      label: LINE_LABELS["hon-hop"],
      base: honHopBase,
      baseUnit: "vnd",
      amount: honHopBase * pctToFactor(r.honHopPct),
      rateNote: formatRatePct(r.honHopPct),
    },
  };

  const lines = LINE_ORDER.map((key) => byKey[key]);
  const total = lines.reduce((s, line) => s + line.amount, 0);

  return {
    name: row.name,
    code: row.code,
    lines,
    total,
  };
}

export function buildCommissionForecast2027(
  employees: EmployeeSummaryRow[],
  config: CommissionConfig2027,
  asOfDate: string,
): CommissionForecast2027 {
  const people = employees
    .map((row) => buildTvvCommission2027(row, config))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "vi"));
  const grandTotal = people.reduce((s, p) => s + p.total, 0);
  return { asOfDate, people, grandTotal };
}

export function defaultCommissionConfig2027(): CommissionConfig2027 {
  return createDefaultCommissionConfig2027();
}

export type { CommissionConfig2027, CommissionRates2027 };
