"use client";

import { useEffect, useMemo, useState } from "react";
import { Settings2, Upload } from "lucide-react";

import { ReportCardNav } from "@/components/report/report-card-nav";
import { Button } from "@/components/ui/button";
import {
  fetchSavedTarget2027,
  fetchTranBaoConfig,
  fetchVisitors2027,
  saveTranBaoConfigApi,
  saveVisitorCount2027,
} from "@/lib/report2027/api";
import { suggestDefaultTranBaoCodes } from "@/lib/report2027/classify";
import { buildReportSnapshot2027 } from "@/lib/report2027/engine";
import { useReport2027Store } from "@/lib/report2027/store";
import type { TranBaoConfig } from "@/lib/report2027/types";

import { CrCard } from "./cr-card";
import { DailyTable } from "./daily-table";
import { EmployeeTable } from "./employee-table";
import { StoreSummaryTable } from "./store-summary-table";
import { TopProductsCard } from "./top-products-card";
import { TranBaoConfigDialog } from "./tran-bao-config-dialog";

function formatDateVi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function ReportScreen2027() {
  const sales = useReport2027Store((s) => s.sales);
  const target = useReport2027Store((s) => s.target);
  const setTarget = useReport2027Store((s) => s.setTarget);
  const selectedDate = useReport2027Store((s) => s.selectedDate);
  const setSelectedDate = useReport2027Store((s) => s.setSelectedDate);
  const tranBaoConfig = useReport2027Store((s) => s.tranBaoConfig);
  const setTranBaoConfig = useReport2027Store((s) => s.setTranBaoConfig);
  const visitorCounts = useReport2027Store((s) => s.visitorCounts);
  const setVisitorCounts = useReport2027Store((s) => s.setVisitorCounts);
  const setVisitorCount = useReport2027Store((s) => s.setVisitorCount);
  const clearSales = useReport2027Store((s) => s.clearSales);
  const storeCode = useReport2027Store((s) => s.storeCode);
  const productCatalog = useReport2027Store((s) => s.productCatalog);
  const salesFilename = useReport2027Store((s) => s.salesFilename);
  const dates = useReport2027Store((s) => s.dates);

  const [configOpen, setConfigOpen] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);

  const reportDate = selectedDate ?? dates[dates.length - 1] ?? null;
  const planMonth = target?.planMonth ?? reportDate?.slice(0, 7) ?? null;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [targetRes, config] = await Promise.all([
          fetchSavedTarget2027(),
          fetchTranBaoConfig(),
        ]);
        if (cancelled) return;
        if (targetRes.target && targetRes.savedTarget) {
          setTarget(targetRes.target, targetRes.savedTarget);
        }
        setTranBaoConfig(config);
      } finally {
        if (!cancelled) setBootstrapped(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setTarget, setTranBaoConfig]);

  useEffect(() => {
    if (!planMonth) return;
    void fetchVisitors2027(planMonth)
      .then((counts) => setVisitorCounts(counts))
      .catch(() => {});
  }, [planMonth, setVisitorCounts]);

  const snapshot = useMemo(() => {
    if (!target || !reportDate || sales.length === 0) return null;
    return buildReportSnapshot2027({
      sales,
      target,
      tranBaoConfig,
      reportDate,
      visitorsByDate: visitorCounts,
      storeCode,
      productCatalog,
    });
  }, [
    sales,
    target,
    tranBaoConfig,
    reportDate,
    visitorCounts,
    storeCode,
    productCatalog,
  ]);

  const suggestedTranBaoCodes = useMemo(
    () => suggestDefaultTranBaoCodes(sales),
    [sales],
  );

  const navItems = useMemo(
    () => [
      { id: "r27-summary", label: "Tổng quan" },
      { id: "r27-ops", label: "Vận hành" },
      { id: "r27-employees", label: "Tư vấn viên" },
      { id: "r27-products", label: "Top SP" },
      { id: "r27-days", label: "Tất cả ngày" },
    ],
    [],
  );

  if (!bootstrapped) {
    return (
      <div className="flex h-dvh items-center justify-center text-muted-foreground">Đang tải…</div>
    );
  }

  if (!target || !reportDate || !snapshot) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 px-6">
        <p className="text-muted-foreground">Thiếu dữ liệu báo cáo. Hãy upload lại.</p>
        <Button onClick={clearSales}>
          <Upload className="h-4 w-4" />
          Upload lại
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="shrink-0 border-b border-border/60 bg-card/80 px-4 py-3 backdrop-blur md:px-6">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-primary">Báo cáo 2027</p>
            <h1 className="truncate text-xl font-bold md:text-2xl">
              {storeCode ? `${storeCode} · ` : ""}
              {formatDateVi(reportDate)}
            </h1>
            <p className="truncate text-xs text-muted-foreground">
              {salesFilename} · {sales.length} dòng · {dates.length} ngày
              {target.planMonth ? ` · KH ${target.planMonth}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Ngày
              <select
                className="h-9 rounded-full border border-border bg-card px-3 text-sm font-medium text-foreground"
                value={reportDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              >
                {dates.map((d) => (
                  <option key={d} value={d}>
                    {formatDateVi(d)}
                  </option>
                ))}
              </select>
            </label>
            <Button type="button" variant="outline" size="sm" onClick={() => setConfigOpen(true)}>
              <Settings2 className="h-4 w-4" />
              Trân Bảo
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={clearSales}>
              <Upload className="h-4 w-4" />
              Upload doanh số
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 overflow-auto px-4 pb-6 md:px-6 lg:pr-52">
        <ReportCardNav items={navItems} />

        <div id="r27-summary" className="scroll-mt-4 pt-5">
          <StoreSummaryTable rows={snapshot.summary} reportDate={reportDate} />
        </div>

        <div id="r27-ops" className="scroll-mt-4 pt-5">
          <CrCard
            reportDate={reportDate}
            day={snapshot.crDay}
            mtd={snapshot.crMtd}
            visitorCount={visitorCounts[reportDate] ?? null}
            onSaveVisitor={async (count) => {
              setVisitorCount(reportDate, count);
              const counts = await saveVisitorCount2027(reportDate, count);
              setVisitorCounts(counts);
            }}
          />
        </div>

        <div id="r27-employees" className="scroll-mt-4">
          <EmployeeTable rows={snapshot.employees} />
        </div>

        <div id="r27-products" className="scroll-mt-4">
          <TopProductsCard rows={snapshot.topProducts} />
        </div>

        <div id="r27-days" className="scroll-mt-4">
          <DailyTable
            rows={snapshot.daily}
            selectedDate={reportDate}
            onSelectDate={setSelectedDate}
          />
        </div>
      </main>

      <TranBaoConfigDialog
        open={configOpen}
        onOpenChange={setConfigOpen}
        config={tranBaoConfig}
        catalog={productCatalog}
        suggestedCodes={suggestedTranBaoCodes}
        onSave={async (config: TranBaoConfig) => {
          const saved = await saveTranBaoConfigApi(config);
          setTranBaoConfig(saved);
        }}
      />
    </div>
  );
}
