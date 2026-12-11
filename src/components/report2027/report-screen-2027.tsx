"use client";

import { useEffect, useMemo, useState } from "react";
import { Percent, Settings2, Upload } from "lucide-react";
import { toast } from "sonner";

import { ReportCardNav } from "@/components/report/report-card-nav";
import { Button } from "@/components/ui/button";
import {
  fetchSavedTarget2027,
  fetchTranBaoConfig,
  fetchVisitors2027,
  saveTranBaoConfigApi,
  saveVisitorDay2027,
} from "@/lib/report2027/api";
import {
  buildAutoTranBaoConfig,
  sameTranBaoCodes,
  suggestDefaultTranBaoCodes,
} from "@/lib/report2027/classify";
import { buildCommissionForecast2027 } from "@/lib/report2027/commission";
import { buildReportSnapshot2027 } from "@/lib/report2027/engine";
import { useReport2027Store } from "@/lib/report2027/store";
import type { TranBaoConfig } from "@/lib/report2027/types";

import { CommissionConfigDialog2027 } from "./commission-config-dialog";
import { CommissionForecastCard2027 } from "./commission-forecast-card";
import { CrCard } from "./cr-card";
import { DailyTable } from "./daily-table";
import { EmployeeTable } from "./employee-table";
import { StoreSummaryTable } from "./store-summary-table";
import { TopProductsCard } from "./top-products-card";
import { TranBaoConfigDialog } from "./tran-bao-config-dialog";
import { TranBaoEmployeeCard } from "./tran-bao-employee-card";

function formatDateVi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function ReportScreen2027() {
  const sales = useReport2027Store((s) => s.sales);
  const target = useReport2027Store((s) => s.target);
  const setTarget = useReport2027Store((s) => s.setTarget);
  const setSelectedDate = useReport2027Store((s) => s.setSelectedDate);
  const tranBaoConfig = useReport2027Store((s) => s.tranBaoConfig);
  const setTranBaoConfig = useReport2027Store((s) => s.setTranBaoConfig);
  const commissionConfig = useReport2027Store((s) => s.commissionConfig);
  const setCommissionConfig = useReport2027Store((s) => s.setCommissionConfig);
  const visitorCounts = useReport2027Store((s) => s.visitorCounts);
  const visitorGroups = useReport2027Store((s) => s.visitorGroups);
  const setVisitorCounts = useReport2027Store((s) => s.setVisitorCounts);
  const setVisitorGroups = useReport2027Store((s) => s.setVisitorGroups);
  const setVisitorDay = useReport2027Store((s) => s.setVisitorDay);
  const clearSales = useReport2027Store((s) => s.clearSales);
  const storeCode = useReport2027Store((s) => s.storeCode);
  const productCatalog = useReport2027Store((s) => s.productCatalog);
  const salesFilename = useReport2027Store((s) => s.salesFilename);
  const dates = useReport2027Store((s) => s.dates);

  const [configOpen, setConfigOpen] = useState(false);
  const [commissionOpen, setCommissionOpen] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);

  /** Trang tổng luôn lũy kế đến ngày cuối trong data. */
  const reportDate = dates[dates.length - 1] ?? null;
  const planMonth = target?.planMonth ?? reportDate?.slice(0, 7) ?? null;

  useEffect(() => {
    if (reportDate) setSelectedDate(reportDate);
  }, [reportDate, setSelectedDate]);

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
      .then((payload) => {
        setVisitorCounts(payload.counts);
        setVisitorGroups(payload.groups);
      })
      .catch(() => {});
  }, [planMonth, setVisitorCounts, setVisitorGroups]);

  const snapshot = useMemo(() => {
    if (!target || !reportDate || sales.length === 0) return null;
    return buildReportSnapshot2027({
      sales,
      target,
      tranBaoConfig,
      reportDate,
      visitorsByDate: visitorCounts,
      visitorGroupsByDate: visitorGroups,
      storeCode,
      productCatalog,
    });
  }, [
    sales,
    target,
    tranBaoConfig,
    reportDate,
    visitorCounts,
    visitorGroups,
    storeCode,
    productCatalog,
  ]);

  const suggestedTranBaoCodes = useMemo(
    () => suggestDefaultTranBaoCodes(sales),
    [sales],
  );

  useEffect(() => {
    if (!bootstrapped || sales.length === 0) return;
    const auto = buildAutoTranBaoConfig(sales);
    if (!auto.productCodes.length) return;
    if (sameTranBaoCodes(auto.productCodes, tranBaoConfig.productCodes)) return;
    setTranBaoConfig(auto);
    void saveTranBaoConfigApi(auto)
      .then((saved) => setTranBaoConfig(saved))
      .catch(() => {});
  }, [
    bootstrapped,
    sales,
    tranBaoConfig.productCodes,
    setTranBaoConfig,
  ]);

  const commissionForecast = useMemo(() => {
    if (!snapshot || !reportDate) return null;
    return buildCommissionForecast2027(
      snapshot.employees,
      commissionConfig,
      reportDate,
      {
        sales,
        tranBaoConfig,
      },
    );
  }, [snapshot, commissionConfig, reportDate, sales, tranBaoConfig]);

  const employeeNames = useMemo(
    () => snapshot?.employees.map((e) => e.name) ?? [],
    [snapshot],
  );

  const navItems = useMemo(
    () => [
      { id: "r27-summary", label: "Tổng quan" },
      { id: "r27-employees", label: "Tư vấn viên" },
      { id: "r27-commission", label: "Hoa hồng" },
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
        <Button
          onClick={() => {
            clearSales();
            toast.message("Quay lại màn hình upload");
          }}
        >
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
              Lũy kế đến {formatDateVi(reportDate)}
            </h1>
            <p className="truncate text-xs text-muted-foreground">
              {salesFilename} · {sales.length} dòng · {dates.length} ngày
              {target.planMonth ? ` · KH ${target.planMonth}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCommissionOpen(true)}>
              <Percent className="h-4 w-4" />
              Hoa hồng
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setConfigOpen(true)}>
              <Settings2 className="h-4 w-4" />
              Trân Bảo
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                clearSales();
                toast.message("Đã thoát báo cáo — chọn lại file doanh số");
              }}
            >
              <Upload className="h-4 w-4" />
              Upload doanh số
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 overflow-auto px-4 pb-6 md:px-6 lg:pr-52">
        <ReportCardNav items={navItems} />

        <div id="r27-summary" className="scroll-mt-4 space-y-5 mt-5">
          <CrCard reportDate={reportDate} mtd={snapshot.crMtd} />
          <StoreSummaryTable
            rows={snapshot.summary}
            reportDate={reportDate}
            employees={snapshot.employees}
            daily={snapshot.daily}
            products={snapshot.topProducts}
            sales={sales}
            tranBaoConfig={tranBaoConfig}
          />
        </div>

        <div id="r27-employees" className="scroll-mt-4">
          <EmployeeTable rows={snapshot.employees} reportDate={reportDate} />
          <TranBaoEmployeeCard rows={snapshot.employees} reportDate={reportDate} />
        </div>

        {commissionForecast ? (
          <div id="r27-commission" className="scroll-mt-4">
            <CommissionForecastCard2027
              data={commissionForecast}
              onOpenConfig={() => setCommissionOpen(true)}
            />
          </div>
        ) : null}

        <div id="r27-products" className="scroll-mt-4">
          <TopProductsCard rows={snapshot.topProducts} />
        </div>

        <div id="r27-days" className="scroll-mt-4">
          <DailyTable
            rows={snapshot.daily}
            reportDate={reportDate}
            sales={sales}
            tranBaoConfig={tranBaoConfig}
            visitorCounts={visitorCounts}
            visitorGroups={visitorGroups}
            onSaveVisitorDay={async (date, count, groups) => {
              try {
                setVisitorDay(date, count, groups);
                const payload = await saveVisitorDay2027(date, count, groups);
                setVisitorCounts(payload.counts);
                setVisitorGroups(payload.groups);
                toast.success(`Đã lưu lượt khách ngày ${date.slice(8)}/${date.slice(5, 7)}`);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Lưu lượt khách thất bại");
                throw err;
              }
            }}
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
          try {
            const saved = await saveTranBaoConfigApi(config);
            setTranBaoConfig(saved);
            toast.success(`Đã lưu cấu hình Trân Bảo (${saved.productCodes.length} mã)`);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Lưu Trân Bảo thất bại");
            throw err;
          }
        }}
      />

      <CommissionConfigDialog2027
        open={commissionOpen}
        onOpenChange={setCommissionOpen}
        value={commissionConfig}
        employeeNames={employeeNames}
        onSave={(config) => {
          setCommissionConfig(config);
          toast.success(
            config.chtName.trim()
              ? `Đã lưu hoa hồng · cấp ${config.storeLevel} · CHT ${config.chtName.trim()}`
              : `Đã lưu hoa hồng · cấp cửa hàng ${config.storeLevel}`,
          );
        }}
      />
    </div>
  );
}
