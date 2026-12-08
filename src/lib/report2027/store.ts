"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { DEFAULT_TRAN_BAO_CONFIG } from "./defaults";
import type {
  ProductCatalogItem2027,
  SavedTarget2027Meta,
  SalesRow2027,
  TargetData2027,
  TranBaoConfig,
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
  selectedDate: string | null;
  visitorCounts: Record<string, number>;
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
  setSelectedDate: (date: string) => void;
  setVisitorCounts: (counts: Record<string, number>) => void;
  setVisitorCount: (date: string, count: number | null) => void;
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
  selectedDate: null as string | null,
  visitorCounts: {} as Record<string, number>,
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
      setSelectedDate: (date) => set({ selectedDate: date }),
      setVisitorCounts: (counts) => set({ visitorCounts: counts }),
      setVisitorCount: (date, count) =>
        set((state) => {
          const next = { ...state.visitorCounts };
          if (count == null) delete next[date];
          else next[date] = Math.max(0, Math.floor(count));
          return { visitorCounts: next };
        }),

      clearSales: () =>
        set((state) => ({
          ...initial,
          target: state.target,
          savedTarget: state.savedTarget,
          tranBaoConfig: state.tranBaoConfig,
          visitorCounts: state.visitorCounts,
        })),

      reset: () => set({ ...initial }),
    }),
    {
      name: "reportbtmh-bao-cao-2027",
      version: 2,
      migrate: (persisted) => {
        const state = persisted as {
          tranBaoConfig?: { productCodes?: string[]; productLines?: string[] };
        };
        if (!state.tranBaoConfig || !Array.isArray(state.tranBaoConfig.productCodes)) {
          state.tranBaoConfig = { ...DEFAULT_TRAN_BAO_CONFIG };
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
        visitorCounts: state.visitorCounts,
      }),
    },
  ),
);
