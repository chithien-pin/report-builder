/**
 * Đơn giá TVV / CHT theo Tờ trình điều chỉnh HH KBL (áp dụng từ T8/2026).
 * Vàng ta = SL × đơn giá + TIEN CONG BAN × %.
 * CHP = 80% đơn giá CHT.
 * Bạc: Excel NVBH. Trân Bảo: Excel HH Trân Bảo (đ/miếng × bậc), không dùng tranBaoPerChi.
 */

import type { TranBaoMonthMode2027 } from "./commission-tran-bao";

export type StoreLevel2027 = 1 | 2 | 3 | 4 | 5;

export const STORE_LEVELS_2027: StoreLevel2027[] = [1, 2, 3, 4, 5];

export const DEFAULT_STORE_LEVEL_2027: StoreLevel2027 = 5;

/** Cửa hàng phó hưởng 80% đơn giá CHT (tờ trình). */
export const CHT_DEPUTY_FACTOR_2027 = 0.8;

export interface CommissionRates2027 {
  /** Vàng tích trữ: đ / chỉ */
  vangTtPerChi: number;
  /** Bạc tích trữ: đ / chỉ */
  bacTtPerChi: number;
  /** TS vàng ta: đ / chỉ */
  vangTaPerChi: number;
  /** TS vàng ta: % tiền công bán */
  vangTaLaborPct: number;
  /** TS Ý + BST: % DT */
  yBstPct: number;
  /** TS vàng Tây khác: % DT */
  vangTayPct: number;
  /** Hỗn hợp: % DT */
  honHopPct: number;
  /**
   * @deprecated Trân Bảo tính theo Excel (đ/miếng × bậc). Giữ field để tương thích config cũ.
   */
  tranBaoPerChi: number;
}

export interface CommissionConfig2027 {
  storeLevel: StoreLevel2027;
  /** Tên Cửa hàng trưởng / phó */
  chtName: string;
  /** true = Cửa hàng phó (80% đơn giá CHT) */
  chtDeputy: boolean;
  /**
   * Trân Bảo: `first` = đơn giá tháng đầu; `tiered` = tháng theo bậc (mặc định).
   */
  tranBaoMonthMode: TranBaoMonthMode2027;
  rates: CommissionRates2027;
  ratesCht: CommissionRates2027;
}

type PolicyCore = Omit<CommissionRates2027, "bacTtPerChi" | "tranBaoPerChi">;

/** Bảng TVV theo cấp shop — tờ trình T8/2026. */
export const POLICY_TVV_RATES_BY_LEVEL: Record<StoreLevel2027, PolicyCore> = {
  1: {
    vangTtPerChi: 3_000,
    vangTaPerChi: 3_000,
    vangTaLaborPct: 2.5,
    yBstPct: 0.9,
    vangTayPct: 1.35,
    honHopPct: 0.9,
  },
  2: {
    vangTtPerChi: 3_300,
    vangTaPerChi: 3_300,
    vangTaLaborPct: 2.8,
    yBstPct: 0.95,
    vangTayPct: 1.425,
    honHopPct: 0.95,
  },
  3: {
    vangTtPerChi: 3_600,
    vangTaPerChi: 3_600,
    vangTaLaborPct: 2.95,
    yBstPct: 0.99,
    vangTayPct: 1.485,
    honHopPct: 0.99,
  },
  4: {
    vangTtPerChi: 3_900,
    vangTaPerChi: 3_900,
    vangTaLaborPct: 3.09,
    yBstPct: 1.04,
    vangTayPct: 1.56,
    honHopPct: 1.04,
  },
  5: {
    vangTtPerChi: 4_200,
    vangTaPerChi: 4_200,
    vangTaLaborPct: 3.25,
    yBstPct: 1.08,
    vangTayPct: 1.62,
    honHopPct: 1.08,
  },
};

/**
 * Bảng CHT theo cấp — tờ trình T8/2026.
 * VTT giữ mức hiện hành (500→750); vàng ta SL = cùng mức; + % tiền công mới.
 */
export const POLICY_CHT_RATES_BY_LEVEL: Record<StoreLevel2027, PolicyCore> = {
  1: {
    vangTtPerChi: 500,
    vangTaPerChi: 500,
    vangTaLaborPct: 0.5,
    yBstPct: 0.18,
    vangTayPct: 0.27,
    honHopPct: 0.18,
  },
  2: {
    vangTtPerChi: 550,
    vangTaPerChi: 550,
    vangTaLaborPct: 0.56,
    yBstPct: 0.19,
    vangTayPct: 0.285,
    honHopPct: 0.19,
  },
  3: {
    vangTtPerChi: 600,
    vangTaPerChi: 600,
    vangTaLaborPct: 0.59,
    yBstPct: 0.2,
    vangTayPct: 0.3,
    honHopPct: 0.2,
  },
  4: {
    vangTtPerChi: 650,
    vangTaPerChi: 650,
    vangTaLaborPct: 0.618,
    yBstPct: 0.21,
    vangTayPct: 0.315,
    honHopPct: 0.21,
  },
  5: {
    vangTtPerChi: 750,
    vangTaPerChi: 750,
    vangTaLaborPct: 0.65,
    yBstPct: 0.22,
    vangTayPct: 0.33,
    honHopPct: 0.22,
  },
};

/** Bạc TVV — Excel NVBH. tranBaoPerChi chỉ còn tương thích UI cũ. */
export const EXTRA_TVV_RATES_2027 = {
  bacTtPerChi: 2780 / 43,
  tranBaoPerChi: 0,
} as const;

export function ratesTvvForStoreLevel2027(level: StoreLevel2027): CommissionRates2027 {
  return {
    ...POLICY_TVV_RATES_BY_LEVEL[level],
    bacTtPerChi: EXTRA_TVV_RATES_2027.bacTtPerChi,
    tranBaoPerChi: EXTRA_TVV_RATES_2027.tranBaoPerChi,
  };
}

/** CHT: bạc tích luỹ giữ theo đơn giá VTT CHT; không thưởng Trân Bảo theo tờ trình. */
export function ratesChtForStoreLevel2027(level: StoreLevel2027): CommissionRates2027 {
  const core = POLICY_CHT_RATES_BY_LEVEL[level];
  return {
    ...core,
    bacTtPerChi: core.vangTtPerChi,
    tranBaoPerChi: 0,
  };
}

/** @deprecated dùng ratesTvvForStoreLevel2027 */
export function ratesForStoreLevel2027(level: StoreLevel2027): CommissionRates2027 {
  return ratesTvvForStoreLevel2027(level);
}

export const DEFAULT_COMMISSION_RATES_2027: CommissionRates2027 =
  ratesTvvForStoreLevel2027(DEFAULT_STORE_LEVEL_2027);

export function createDefaultCommissionConfig2027(): CommissionConfig2027 {
  const level = DEFAULT_STORE_LEVEL_2027;
  return {
    storeLevel: level,
    chtName: "",
    chtDeputy: false,
    tranBaoMonthMode: "tiered",
    rates: ratesTvvForStoreLevel2027(level),
    ratesCht: ratesChtForStoreLevel2027(level),
  };
}

export function cloneCommissionRates2027(
  rates: CommissionRates2027 = DEFAULT_COMMISSION_RATES_2027,
): CommissionRates2027 {
  return { ...rates };
}

export function asStoreLevel2027(value: string | number): StoreLevel2027 {
  const n = Number(value);
  return (STORE_LEVELS_2027.includes(n as StoreLevel2027)
    ? n
    : DEFAULT_STORE_LEVEL_2027) as StoreLevel2027;
}
