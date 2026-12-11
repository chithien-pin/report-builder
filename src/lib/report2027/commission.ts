import {
  CHT_DEPUTY_FACTOR_2027,
  createDefaultCommissionConfig2027,
  type CommissionConfig2027,
  type CommissionRates2027,
} from "./commission-defaults";
import {
  computeTranBaoCommission2027,
  formatTranBaoRateNote2027,
  type TranBaoCommissionResult2027,
  type TranBaoEmployeeCommission2027,
  type TranBaoMonthMode2027,
} from "./commission-tran-bao";
import { matchesTranBao } from "./classify";
import type { EmployeeSummaryRow, GroupId, SalesRow2027, TranBaoConfig } from "./types";

export type CommissionLineKey2027 =
  | "vang-tt"
  | "bac-tt"
  | "vang-ta"
  | "y-bst"
  | "vang-tay"
  | "tran-bao"
  | "hon-hop";

export type CommissionRole2027 = "tvv" | "cht";

export interface CommissionLine2027 {
  key: CommissionLineKey2027;
  label: string;
  base: number;
  baseUnit: "chi" | "vnd" | "mien";
  baseLabel?: string;
  amount: number;
  rateNote: string;
  detail?: string;
}

export interface CommissionPerson2027 {
  role: CommissionRole2027;
  name: string;
  code: string;
  lines: CommissionLine2027[];
  total: number;
  note?: string;
}

export interface CommissionForecast2027 {
  asOfDate: string;
  people: CommissionPerson2027[];
  cht: CommissionPerson2027 | null;
  grandTotal: number;
  tranBaoMode: TranBaoMonthMode2027;
}

type GroupMetricInput = {
  slPayroll: number;
  revenue: number;
  laborFee: number;
};

const LINE_ORDER: CommissionLineKey2027[] = [
  "vang-tt",
  "bac-tt",
  "vang-ta",
  "y-bst",
  "vang-tay",
  "hon-hop",
  "tran-bao",
];

const LINE_LABELS: Record<CommissionLineKey2027, string> = {
  "vang-tt": "Tích trữ (chỉ)",
  "bac-tt": "Bạc tích trữ (chỉ)",
  "vang-ta": "TS vàng ta",
  "y-bst": "TS Ý + BST",
  "vang-tay": "TS vàng Tây khác",
  "tran-bao": "Trân Bảo",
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

function scaleRates(rates: CommissionRates2027, factor: number): CommissionRates2027 {
  if (factor === 1) return rates;
  return {
    vangTtPerChi: rates.vangTtPerChi * factor,
    bacTtPerChi: rates.bacTtPerChi * factor,
    vangTaPerChi: rates.vangTaPerChi * factor,
    vangTaLaborPct: rates.vangTaLaborPct * factor,
    yBstPct: rates.yBstPct * factor,
    vangTayPct: rates.vangTayPct * factor,
    honHopPct: rates.honHopPct * factor,
    tranBaoPerChi: rates.tranBaoPerChi * factor,
  };
}

function emptyGroupMetrics(): Record<GroupId, GroupMetricInput> {
  return {
    "vang-tt": { slPayroll: 0, revenue: 0, laborFee: 0 },
    "bac-tt": { slPayroll: 0, revenue: 0, laborFee: 0 },
    "vang-ta": { slPayroll: 0, revenue: 0, laborFee: 0 },
    "y-bst": { slPayroll: 0, revenue: 0, laborFee: 0 },
    "vang-tay": { slPayroll: 0, revenue: 0, laborFee: 0 },
    "hon-hop": { slPayroll: 0, revenue: 0, laborFee: 0 },
    "tran-bao": { slPayroll: 0, revenue: 0, laborFee: 0 },
  };
}

function metricsFromEmployee(row: EmployeeSummaryRow): Record<GroupId, GroupMetricInput> {
  const out = emptyGroupMetrics();
  for (const id of Object.keys(out) as GroupId[]) {
    const g = row.groups[id];
    out[id] = {
      slPayroll: g.slPayroll,
      revenue: g.revenue,
      laborFee: g.laborFee ?? 0,
    };
  }
  return out;
}

function sumStoreMetrics(
  employees: EmployeeSummaryRow[],
): Record<GroupId, GroupMetricInput> {
  const out = emptyGroupMetrics();
  for (const row of employees) {
    for (const id of Object.keys(out) as GroupId[]) {
      const g = row.groups[id];
      out[id].slPayroll += g.slPayroll;
      out[id].revenue += g.revenue;
      out[id].laborFee += g.laborFee ?? 0;
    }
  }
  return out;
}

function buildLinesWithoutTranBao(
  g: Record<GroupId, GroupMetricInput>,
  rates: CommissionRates2027,
): CommissionLine2027[] {
  const r = rates;
  const vangTtBase = g["vang-tt"].slPayroll;
  const bacTtBase = g["bac-tt"].slPayroll;
  const vangTaSl = g["vang-ta"].slPayroll;
  const vangTaLaborFee = g["vang-ta"].laborFee;
  const vangTaSlAmount = vangTaSl * r.vangTaPerChi;
  const vangTaLabor = vangTaLaborFee * pctToFactor(r.vangTaLaborPct);
  const vangTaAmount = vangTaSlAmount + vangTaLabor;

  const yBstBase = g["y-bst"].revenue;
  const vangTayBase = g["vang-tay"].revenue;
  const honHopBase = g["hon-hop"].revenue;

  const byKey: Record<Exclude<CommissionLineKey2027, "tran-bao">, CommissionLine2027> = {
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
    "hon-hop": {
      key: "hon-hop",
      label: LINE_LABELS["hon-hop"],
      base: honHopBase,
      baseUnit: "vnd",
      amount: honHopBase * pctToFactor(r.honHopPct),
      rateNote: formatRatePct(r.honHopPct),
    },
  };

  return LINE_ORDER.filter((k) => k !== "tran-bao").map((key) => byKey[key as Exclude<CommissionLineKey2027, "tran-bao">]);
}

function insertTranBaoLine(
  lines: CommissionLine2027[],
  line: CommissionLine2027,
): CommissionLine2027[] {
  const idx = LINE_ORDER.indexOf("tran-bao");
  const next = [...lines];
  next.splice(Math.max(0, idx), 0, line);
  return next;
}

function findTranBaoRows(
  sales: SalesRow2027[],
  config: TranBaoConfig,
): SalesRow2027[] {
  return sales.filter((row) => matchesTranBao(row, config));
}

function resolveEmployeeTb(
  row: EmployeeSummaryRow,
  tb: TranBaoCommissionResult2027,
) {
  const byCode = tb.tvvByEmployee.get(row.code.trim());
  if (byCode) return byCode;
  const name = row.name.trim().normalize("NFC");
  for (const v of tb.tvvByEmployee.values()) {
    if (v.name.trim().normalize("NFC") === name) return v;
  }
  return null;
}

function buildTranBaoTvvLine(
  emp: TranBaoEmployeeCommission2027,
  mode: TranBaoMonthMode2027,
): CommissionLine2027 {
  return {
    key: "tran-bao",
    label: LINE_LABELS["tran-bao"],
    base: emp.pieces,
    baseUnit: "mien",
    baseLabel: `${emp.pieces.toLocaleString("vi-VN")} miếng · ${emp.chi.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} chỉ`,
    amount: emp.amount,
    rateNote: formatTranBaoRateNote2027(mode),
    detail: "Đơn giá theo bản vị × tỷ lệ TVV theo bậc sản lượng (Excel HH Trân Bảo)",
  };
}

function buildTranBaoChtLine(
  tb: TranBaoCommissionResult2027,
  factor: number,
): CommissionLine2027 {
  const amount = tb.chtTotal * factor;
  return {
    key: "tran-bao",
    label: LINE_LABELS["tran-bao"],
    base: tb.pieces,
    baseUnit: "mien",
    baseLabel: `${tb.pieces.toLocaleString("vi-VN")} miếng (toàn CH)`,
    amount,
    rateNote: formatTranBaoRateNote2027(tb.mode),
    detail: "Tỷ lệ CHT trên từng miếng theo bậc SL TVV bán (Excel)",
  };
}

/** Hoa hồng TVV — tờ trình T8/2026 + Trân Bảo Excel. */
export function buildTvvCommission2027(
  row: EmployeeSummaryRow,
  config: CommissionConfig2027,
  tb: TranBaoCommissionResult2027 | null = null,
): CommissionPerson2027 {
  const lines = buildLinesWithoutTranBao(metricsFromEmployee(row), config.rates);
  const empTb = tb ? resolveEmployeeTb(row, tb) : null;
  const withTb = empTb
    ? insertTranBaoLine(lines, buildTranBaoTvvLine(empTb, tb!.mode))
    : insertTranBaoLine(lines, {
        key: "tran-bao",
        label: LINE_LABELS["tran-bao"],
        base: 0,
        baseUnit: "mien",
        amount: 0,
        rateNote: formatTranBaoRateNote2027(tb?.mode ?? "tiered"),
      });
  const total = withTb.reduce((s, line) => s + line.amount, 0);
  return {
    role: "tvv",
    name: row.name,
    code: row.code,
    lines: withTb,
    total,
  };
}

/** Hoa hồng CHT trên tổng cửa hàng (cộng tất cả TVV). */
export function buildChtCommission2027(
  employees: EmployeeSummaryRow[],
  config: CommissionConfig2027,
  tb: TranBaoCommissionResult2027 | null = null,
): CommissionPerson2027 | null {
  const name = config.chtName.trim();
  if (!name) return null;

  const factor = config.chtDeputy ? CHT_DEPUTY_FACTOR_2027 : 1;
  const rates = scaleRates(config.ratesCht, factor);
  const lines = buildLinesWithoutTranBao(sumStoreMetrics(employees), rates);
  const withTb = insertTranBaoLine(
    lines,
    tb
      ? buildTranBaoChtLine(tb, factor)
      : {
          key: "tran-bao",
          label: LINE_LABELS["tran-bao"],
          base: 0,
          baseUnit: "mien",
          amount: 0,
          rateNote: formatTranBaoRateNote2027("tiered"),
        },
  );
  const total = withTb.reduce((s, line) => s + line.amount, 0);
  const noteParts = [
    `Cấp CH ${config.storeLevel}`,
    config.chtDeputy ? "CHP 80% đơn giá CHT" : "CHT",
    "Tính trên tổng cửa hàng",
  ];

  return {
    role: "cht",
    name,
    code: "",
    lines: withTb,
    total,
    note: noteParts.join(" · "),
  };
}

export function buildCommissionForecast2027(
  employees: EmployeeSummaryRow[],
  config: CommissionConfig2027,
  asOfDate: string,
  opts?: {
    sales?: SalesRow2027[];
    tranBaoConfig?: TranBaoConfig;
    tranBaoMode?: TranBaoMonthMode2027;
  },
): CommissionForecast2027 {
  const mode = opts?.tranBaoMode ?? config.tranBaoMonthMode ?? "tiered";
  const sales = opts?.sales ?? [];
  const tbConfig = opts?.tranBaoConfig ?? { productCodes: [] };
  const tbRows = findTranBaoRows(sales, tbConfig);
  const tb =
    tbRows.length > 0
      ? computeTranBaoCommission2027(tbRows, { asOfDate, mode })
      : null;

  const people = employees
    .map((row) => buildTvvCommission2027(row, config, tb))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "vi"));
  const cht = buildChtCommission2027(employees, config, tb);
  const grandTotal = people.reduce((s, p) => s + p.total, 0) + (cht?.total ?? 0);
  return { asOfDate, people, cht, grandTotal, tranBaoMode: mode };
}

export function defaultCommissionConfig2027(): CommissionConfig2027 {
  return createDefaultCommissionConfig2027();
}

export type { CommissionConfig2027, CommissionRates2027 };
export type { TranBaoMonthMode2027 } from "./commission-tran-bao";
