/**
 * Hoa hồng Trân Bảo — Excel HH Trân Bảo (NVBH).
 * Đơn giá theo bản vị (chỉ/miếng); tháng theo bậc theo thứ tự bán tích lũy từng TVV.
 */

import type { SalesRow2027 } from "./types";

export type TranBaoMonthMode2027 = "first" | "tiered";

const KNOWN_BAN_VI = [0.1, 0.2, 0.3, 0.5, 1] as const;

/** Đơn giá tháng đầu (đ / miếng) theo bản vị. */
export const TRAN_BAO_UNIT_PRICE_FIRST: Record<(typeof KNOWN_BAN_VI)[number], number> = {
  0.1: 7_500,
  0.2: 15_000,
  0.3: 28_500,
  0.5: 45_000,
  1: 75_000,
};

/** Đơn giá từ tháng thứ 2 (đ / miếng) = ⅔ tháng đầu. */
export const TRAN_BAO_UNIT_PRICE_TIERED: Record<(typeof KNOWN_BAN_VI)[number], number> = {
  0.1: 5_000,
  0.2: 10_000,
  0.3: 19_000,
  0.5: 30_000,
  1: 50_000,
};

/**
 * Bậc sản lượng (tháng theo bậc) — thứ tự bán tích lũy mọi bản vị Trân Bảo của TVV.
 * Tỷ lệ TVV / CHT áp trên (SL × đơn giá tháng 2).
 */
export const TRAN_BAO_TIERS_2027 = [
  { maxOrder: 4, tvvShare: 0.6, chtShare: 0.2, factor: 1 },
  { maxOrder: 15, tvvShare: 0.7125, chtShare: 0.2375, factor: 1.15 },
  { maxOrder: 30, tvvShare: 0.825, chtShare: 0.275, factor: 1.3 },
  { maxOrder: Number.POSITIVE_INFINITY, tvvShare: 0.975, chtShare: 0.325, factor: 1.5 },
] as const;

/** Tháng đầu: tỷ lệ hiển thị 97.5% / 32.5% / 10% / 10% (tổng 150%) → chia pool. */
export const TRAN_BAO_FIRST_TVV_SHARE = 0.975 / 1.5;
export const TRAN_BAO_FIRST_CHT_SHARE = 0.325 / 1.5;

export interface TranBaoPieceCommission2027 {
  employeeCode: string;
  employeeName: string;
  date: string;
  banVi: number;
  unitPrice: number;
  orderIndex: number;
  tierFactor: number;
  tvvShare: number;
  chtShare: number;
  tvvAmount: number;
  chtAmount: number;
}

export interface TranBaoEmployeeCommission2027 {
  code: string;
  name: string;
  pieces: number;
  amount: number;
  chi: number;
}

export interface TranBaoCommissionResult2027 {
  mode: TranBaoMonthMode2027;
  pieces: number;
  tvvByEmployee: Map<string, TranBaoEmployeeCommission2027>;
  chtTotal: number;
  detail: TranBaoPieceCommission2027[];
}

export function resolveTranBaoBanVi(goldWeight: number, quantity: number): number {
  const qty = Math.max(1, Math.round(Math.abs(quantity)) || 1);
  const per = Math.abs(goldWeight) / qty;
  let best: (typeof KNOWN_BAN_VI)[number] = KNOWN_BAN_VI[0];
  let bestDist = Math.abs(best - per);
  for (const k of KNOWN_BAN_VI) {
    const d = Math.abs(k - per);
    if (d < bestDist) {
      best = k;
      bestDist = d;
    }
  }
  return best;
}

export function unitPriceForBanVi(
  banVi: number,
  mode: TranBaoMonthMode2027,
): number {
  const key = banVi as (typeof KNOWN_BAN_VI)[number];
  const table = mode === "first" ? TRAN_BAO_UNIT_PRICE_FIRST : TRAN_BAO_UNIT_PRICE_TIERED;
  return table[key] ?? TRAN_BAO_UNIT_PRICE_TIERED[0.1];
}

export function tierForOrderIndex(orderIndex: number): (typeof TRAN_BAO_TIERS_2027)[number] {
  for (const tier of TRAN_BAO_TIERS_2027) {
    if (orderIndex <= tier.maxOrder) return tier;
  }
  return TRAN_BAO_TIERS_2027[TRAN_BAO_TIERS_2027.length - 1]!;
}

type PieceSeed = {
  employeeCode: string;
  employeeName: string;
  date: string;
  orderId: string;
  productCode: string;
  banVi: number;
  sortKey: number;
};

/**
 * Tính HH Trân Bảo từ các dòng sales đã classify là tran-bao (hoặc truyền sẵn).
 * Thứ tự bán: theo ngày → orderId → mã SP → thứ tự dòng; mỗi đơn vị SL = 1 miếng.
 */
export function computeTranBaoCommission2027(
  rows: SalesRow2027[],
  opts: {
    asOfDate: string;
    mode?: TranBaoMonthMode2027;
  },
): TranBaoCommissionResult2027 {
  const mode = opts.mode ?? "tiered";
  const seeds: PieceSeed[] = [];

  rows.forEach((row, rowIdx) => {
    if (row.date > opts.asOfDate) return;
    const qty = Math.max(0, Math.round(row.quantity));
    if (qty <= 0) return;
    const banVi = resolveTranBaoBanVi(row.goldWeight, qty);
    for (let i = 0; i < qty; i++) {
      seeds.push({
        employeeCode: row.employeeCode.trim(),
        employeeName: row.employeeName.trim(),
        date: row.date,
        orderId: row.orderId?.trim() ?? "",
        productCode: row.productCode.trim(),
        banVi,
        sortKey: rowIdx * 1000 + i,
      });
    }
  });

  seeds.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.orderId !== b.orderId) return a.orderId.localeCompare(b.orderId);
    if (a.productCode !== b.productCode) return a.productCode.localeCompare(b.productCode);
    return a.sortKey - b.sortKey;
  });

  const orderByEmp = new Map<string, number>();
  const detail: TranBaoPieceCommission2027[] = [];
  const tvvByEmployee = new Map<string, TranBaoEmployeeCommission2027>();
  let chtTotal = 0;

  for (const seed of seeds) {
    const code = seed.employeeCode || seed.employeeName;
    const next = (orderByEmp.get(code) ?? 0) + 1;
    orderByEmp.set(code, next);

    const unitPrice = unitPriceForBanVi(seed.banVi, mode);
    let tvvShare: number;
    let chtShare: number;
    let tierFactor: number;

    if (mode === "first") {
      tvvShare = TRAN_BAO_FIRST_TVV_SHARE;
      chtShare = TRAN_BAO_FIRST_CHT_SHARE;
      tierFactor = 1.5;
    } else {
      const tier = tierForOrderIndex(next);
      tvvShare = tier.tvvShare;
      chtShare = tier.chtShare;
      tierFactor = tier.factor;
    }

    const tvvAmount = unitPrice * tvvShare;
    const chtAmount = unitPrice * chtShare;
    chtTotal += chtAmount;

    detail.push({
      employeeCode: seed.employeeCode,
      employeeName: seed.employeeName,
      date: seed.date,
      banVi: seed.banVi,
      unitPrice,
      orderIndex: next,
      tierFactor,
      tvvShare,
      chtShare,
      tvvAmount,
      chtAmount,
    });

    const prev = tvvByEmployee.get(code);
    if (prev) {
      prev.pieces += 1;
      prev.amount += tvvAmount;
      prev.chi += seed.banVi;
      if (!prev.name && seed.employeeName) prev.name = seed.employeeName;
    } else {
      tvvByEmployee.set(code, {
        code: seed.employeeCode,
        name: seed.employeeName,
        pieces: 1,
        amount: tvvAmount,
        chi: seed.banVi,
      });
    }
  }

  return {
    mode,
    pieces: detail.length,
    tvvByEmployee,
    chtTotal,
    detail,
  };
}

export function formatTranBaoRateNote2027(mode: TranBaoMonthMode2027): string {
  return mode === "first"
    ? "Excel · tháng đầu · đ/miếng × tỷ lệ"
    : "Excel · tháng bậc · đ/miếng × bậc SL";
}
