"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  createDefaultCommissionConfig2027,
  type CommissionConfig2027,
} from "./commission-defaults";
import { DEFAULT_TRAN_BAO_CONFIG } from "./defaults";
import type {
  ProductCatalogItem2027,
  SavedTarget2027Meta,
  SalesRow2027,
  TargetData2027,
  TranBaoConfig,
  VisitorGroupCounts2027,
} from "./types";

interface Report2027State {
  sales: SalesRow2027[];
  salesFilename: string | null;
  dates: string[];
  storeCode: string | null;
  productCatalog: ProductCatalogItem2027[];
  target: TargetData2027 | null;
  savedTarget: SavedTarget2027Meta | null;
  tranBaoConfig: TranBaoConfig;
  commissionConfig: CommissionConfig2027;
  selectedDate: string | null;
  visitorCounts: Record<string, number>;
  visitorGroups: Record<string, VisitorGroupCounts2027>;
  ready: boolean;

  setSales: (payload: {
    rows: SalesRow2027[];
    filename: string;
    dates: string[];
    storeCode: string | null;
    productCatalog: ProductCatalogItem2027[];
  }) => void;
  setTarget: (target: TargetData2027, meta: SavedTarget2027Meta) => void;
  setSavedTargetMeta: (meta: SavedTarget2027Meta | null) => void;
  setTranBaoConfig: (config: TranBaoConfig) => void;
  setCommissionConfig: (config: CommissionConfig2027) => void;
  setSelectedDate: (date: string) => void;
  setVisitorCounts: (counts: Record<string, number>) => void;
  setVisitorGroups: (groups: Record<string, VisitorGroupCounts2027>) => void;
  setVisitorDay: (
    date: string,
    count: number | null,
    groups: VisitorGroupCounts2027 | null,
  ) => void;
  clearSales: () => void;
  reset: () => void;
}

const initial = {
  sales: [] as SalesRow2027[],
  salesFilename: null as string | null,
  dates: [] as string[],
  storeCode: null as string | null,
  productCatalog: [] as ProductCatalogItem2027[],
  target: null as TargetData2027 | null,
  savedTarget: null as SavedTarget2027Meta | null,
  tranBaoConfig: { ...DEFAULT_TRAN_BAO_CONFIG } as TranBaoConfig,
  commissionConfig: createDefaultCommissionConfig2027(),
  selectedDate: null as string | null,
  visitorCounts: {} as Record<string, number>,
  visitorGroups: {} as Record<string, VisitorGroupCounts2027>,
  ready: false,
};

export const useReport2027Store = create<Report2027State>()(
  persist(
    (set) => ({
      ...initial,

      setSales: (payload) =>
        set({
          sales: payload.rows,
          salesFilename: payload.filename,
          dates: payload.dates,
          storeCode: payload.storeCode,
          productCatalog: payload.productCatalog,
          selectedDate: payload.dates[payload.dates.length - 1] ?? null,
          ready: true,
        }),

      setTarget: (target, meta) => set({ target, savedTarget: meta }),
      setSavedTargetMeta: (meta) => set({ savedTarget: meta }),
      setTranBaoConfig: (config) => set({ tranBaoConfig: config }),
      setCommissionConfig: (config) => set({ commissionConfig: config }),
      setSelectedDate: (date) => set({ selectedDate: date }),
      setVisitorCounts: (counts) => set({ visitorCounts: counts }),
      setVisitorGroups: (groups) => set({ visitorGroups: groups }),
      setVisitorDay: (date, count, groups) =>
        set((state) => {
          const nextCounts = { ...state.visitorCounts };
          if (count == null) delete nextCounts[date];
          else nextCounts[date] = Math.max(0, Math.floor(count));

          const nextGroups = { ...state.visitorGroups };
          if (groups == null) delete nextGroups[date];
          else nextGroups[date] = groups;

          return { visitorCounts: nextCounts, visitorGroups: nextGroups };
        }),

      clearSales: () =>
        set((state) => ({
          ...initial,
          target: state.target,
          savedTarget: state.savedTarget,
          tranBaoConfig: state.tranBaoConfig,
          commissionConfig: state.commissionConfig,
          visitorCounts: state.visitorCounts,
          visitorGroups: state.visitorGroups,
        })),

      reset: () => set({ ...initial }),
    }),
    {
      name: "reportbtmh-bao-cao-2027",
      version: 8,
      migrate: (persisted, version) => {
        const state = persisted as {
          tranBaoConfig?: { productCodes?: string[]; productLines?: string[] };
          visitorGroups?: Record<string, VisitorGroupCounts2027>;
          commissionConfig?: CommissionConfig2027 & {
            ratesCht?: CommissionConfig2027["ratesCht"];
            tranBaoMonthMode?: CommissionConfig2027["tranBaoMonthMode"];
          };
        };
        if (!state.tranBaoConfig || !Array.isArray(state.tranBaoConfig.productCodes)) {
          state.tranBaoConfig = { ...DEFAULT_TRAN_BAO_CONFIG };
        }
        if (!state.visitorGroups) state.visitorGroups = {};
        // v7: thêm hoa hồng CHT theo tờ trình T8/2026
        // v8: Trân Bảo Excel (tháng bậc) — bỏ flat đ/chỉ
        if (
          version < 7 ||
          !state.commissionConfig?.rates?.vangTtPerChi ||
          state.commissionConfig.storeLevel == null ||
          !state.commissionConfig.ratesCht
        ) {
          const next = createDefaultCommissionConfig2027();
          if (state.commissionConfig?.storeLevel) next.storeLevel = state.commissionConfig.storeLevel;
          if (state.commissionConfig?.rates) next.rates = state.commissionConfig.rates;
          if (state.commissionConfig?.chtName) next.chtName = state.commissionConfig.chtName;
          if (state.commissionConfig?.chtDeputy != null) {
            next.chtDeputy = state.commissionConfig.chtDeputy;
          }
          if (state.commissionConfig?.tranBaoMonthMode) {
            next.tranBaoMonthMode = state.commissionConfig.tranBaoMonthMode;
          }
          state.commissionConfig = next;
        } else if (!state.commissionConfig.tranBaoMonthMode) {
          state.commissionConfig.tranBaoMonthMode = "tiered";
        }
        return persisted as typeof initial;
      },
      partialize: (state) => ({
        salesFilename: state.salesFilename,
        dates: state.dates,
        storeCode: state.storeCode,
        productCatalog: state.productCatalog,
        savedTarget: state.savedTarget,
        selectedDate: state.selectedDate,
        tranBaoConfig: state.tranBaoConfig,
        commissionConfig: state.commissionConfig,
        visitorCounts: state.visitorCounts,
        visitorGroups: state.visitorGroups,
      }),
    },
  ),
);
