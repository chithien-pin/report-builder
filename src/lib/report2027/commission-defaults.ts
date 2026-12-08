/**
 * Đơn giá TVV theo Tờ trình điều chỉnh HH KBL (áp dụng từ T8/2026).
 * Vàng ta SL = đơn giá Vàng tích trữ cùng cấp; + % tiền công bán.
 * Bạc / Trân Bảo: giữ theo thực tế Excel NVBH (không có trong bảng cấp tờ trình).
 */

export type StoreLevel2027 = 1 | 2 | 3 | 4 | 5;

export const STORE_LEVELS_2027: StoreLevel2027[] = [1, 2, 3, 4, 5];

export const DEFAULT_STORE_LEVEL_2027: StoreLevel2027 = 5;

export interface CommissionRates2027 {
  /** Vàng tích trữ: đ / chỉ */
  vangTtPerChi: number;
  /** Bạc tích trữ: đ / chỉ (Excel NVBH) */
  bacTtPerChi: number;
  /** TS vàng ta: đ / chỉ (= VTT theo tờ trình) */
  vangTaPerChi: number;
  /** TS vàng ta: % tiền công bán */
  vangTaLaborPct: number;
  /** TS Ý + BST: % DT */
  yBstPct: number;
  /** TS vàng Tây khác: % DT */
  vangTayPct: number;
  /** Hỗn hợp: % DT */
  honHopPct: number;
  /** Trân Bảo / KGBG: đ / chỉ (Excel NVBH, ngoài tờ trình) */
  tranBaoPerChi: number;
}

export interface CommissionConfig2027 {
  storeLevel: StoreLevel2027;
  rates: CommissionRates2027;
}

/** Bảng TVV theo cấp shop — tờ trình T8/2026. */
export const POLICY_TVV_RATES_BY_LEVEL: Record<
  StoreLevel2027,
  Omit<CommissionRates2027, "bacTtPerChi" | "tranBaoPerChi">
> = {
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

/** Bạc & Trân Bảo — giữ từ Excel NVBH. */
export const EXTRA_RATES_2027 = {
  bacTtPerChi: 2780 / 43,
  tranBaoPerChi: 50_000,
} as const;

export function ratesForStoreLevel2027(level: StoreLevel2027): CommissionRates2027 {
  return {
    ...POLICY_TVV_RATES_BY_LEVEL[level],
    bacTtPerChi: EXTRA_RATES_2027.bacTtPerChi,
    tranBaoPerChi: EXTRA_RATES_2027.tranBaoPerChi,
  };
}

export const DEFAULT_COMMISSION_RATES_2027: CommissionRates2027 = ratesForStoreLevel2027(
  DEFAULT_STORE_LEVEL_2027,
);

export function createDefaultCommissionConfig2027(): CommissionConfig2027 {
  return {
    storeLevel: DEFAULT_STORE_LEVEL_2027,
    rates: ratesForStoreLevel2027(DEFAULT_STORE_LEVEL_2027),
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
