"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { FileSpreadsheet, History, Target, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  fetchSalesDatasets2027,
  fetchSavedTarget2027,
  fetchTranBaoConfig,
  loadSalesDataset2027,
  saveTranBaoConfigApi,
  uploadSalesDataset2027,
  uploadTarget2027,
  type SalesDatasetPayload,
} from "@/lib/report2027/api";
import { buildAutoTranBaoConfig } from "@/lib/report2027/classify";
import { useReport2027Store } from "@/lib/report2027/store";
import type { SalesDatasetMeta2027 } from "@/lib/report2027/types";
import { cn } from "@/lib/utils";

function useStoreHydrated() {
  return useSyncExternalStore(
    (onChange) => useReport2027Store.persist.onFinishHydration(onChange),
    () => useReport2027Store.persist.hasHydrated(),
    () => false,
  );
}

function formatUpdatedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateRange(dates: string[]): string {
  if (dates.length === 0) return "—";
  if (dates.length === 1) return dates[0]!;
  return `${dates[0]} → ${dates[dates.length - 1]}`;
}

function FileDrop({
  label,
  hint,
  accept,
  file,
  onFile,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  hint: string;
  accept: string;
  file: File | null;
  onFile: (f: File | null) => void;
  icon: typeof Upload;
  tone?: "primary" | "coral";
}) {
  const [dragging, setDragging] = useState(false);
  const iconBg = tone === "coral" ? "bg-coral-soft text-coral" : "bg-lavender-soft text-primary";

  return (
    <label
      className={cn(
        "soft-card flex w-full min-w-0 cursor-pointer flex-col items-center gap-3 overflow-hidden px-6 py-10 text-center transition-all",
        dragging ? "ring-2 ring-primary/40" : "hover:ring-2 hover:ring-lavender",
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
    >
      <span className={cn("flex h-14 w-14 items-center justify-center rounded-full", iconBg)}>
        <Icon className="h-7 w-7" />
      </span>
      <div className="w-full min-w-0">
        <p className="text-base font-medium text-foreground">{label}</p>
        <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      </div>
      {file ? (
        <p
          className="w-full min-w-0 truncate rounded-full bg-lavender-soft px-4 py-1.5 text-sm font-medium text-primary"
          title={file.name}
        >
          {file.name}
        </p>
      ) : (
        <span className="text-xs text-muted-foreground">Kéo thả hoặc chọn file</span>
      )}
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
      />
    </label>
  );
}

export function Upload2027() {
  const hydrated = useStoreHydrated();
  const setSales = useReport2027Store((s) => s.setSales);
  const setTarget = useReport2027Store((s) => s.setTarget);
  const setSavedTargetMeta = useReport2027Store((s) => s.setSavedTargetMeta);
  const setTranBaoConfig = useReport2027Store((s) => s.setTranBaoConfig);
  const savedTarget = useReport2027Store((s) => s.savedTarget);

  const [sales, setSalesFile] = useState<File | null>(null);
  const [target, setTargetFile] = useState<File | null>(null);
  const [replaceTarget, setReplaceTarget] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SalesDatasetMeta2027[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const refreshHistory = useCallback(async () => {
    try {
      const list = await fetchSalesDatasets2027();
      setHistory(list);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [targetRes, config, list] = await Promise.all([
          fetchSavedTarget2027(),
          fetchTranBaoConfig(),
          fetchSalesDatasets2027().catch(() => [] as SalesDatasetMeta2027[]),
        ]);
        if (cancelled) return;
        if (targetRes.savedTarget && targetRes.target) {
          setTarget(targetRes.target, targetRes.savedTarget);
        } else if (targetRes.savedTarget) {
          setSavedTargetMeta(targetRes.savedTarget);
        }
        setTranBaoConfig(config);
        setHistory(list);
      } catch {
        // ignore bootstrap errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setTarget, setSavedTargetMeta, setTranBaoConfig]);

  const hasSavedTarget = hydrated && Boolean(savedTarget);
  const needTargetFile = !hasSavedTarget || replaceTarget;
  const canSubmit = Boolean(sales) && (!needTargetFile || Boolean(target));

  const applyDataset = useCallback(
    (dataset: SalesDatasetPayload) => {
      setSales({
        rows: dataset.sales,
        filename: dataset.meta.filename,
        dates: dataset.meta.dates,
        storeCode: dataset.meta.storeCode,
        productCatalog: dataset.productCatalog,
      });
      const auto = buildAutoTranBaoConfig(dataset.sales);
      if (auto.productCodes.length) {
        setTranBaoConfig(auto);
        void saveTranBaoConfigApi(auto)
          .then((saved) => setTranBaoConfig(saved))
          .catch(() => {});
      }
    },
    [setSales, setTranBaoConfig],
  );

  const ensureTarget = useCallback(async () => {
    if (needTargetFile && target) {
      const res = await uploadTarget2027(target);
      setTarget(res.target, res.savedTarget);
      return;
    }
    const res = await fetchSavedTarget2027();
    if (!res.target || !res.savedTarget) {
      throw new Error("Chưa có file chỉ tiêu đã lưu");
    }
    setTarget(res.target, res.savedTarget);
  }, [needTargetFile, target, setTarget]);

  const submit = useCallback(async () => {
    if (!sales) {
      setError("Cần file báo cáo Power BI");
      return;
    }
    if (needTargetFile && !target) {
      setError("Cần file phân bổ kế hoạch TVV");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await ensureTarget();
      const dataset = await uploadSalesDataset2027(sales);
      applyDataset(dataset);
      await refreshHistory();
      toast.success(`Đã tải báo cáo ${dataset.meta.filename}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload thất bại";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [sales, target, needTargetFile, ensureTarget, applyDataset, refreshHistory]);

  const openHistoryItem = useCallback(
    async (id: string) => {
      if (needTargetFile && !target && !hasSavedTarget) {
        setError("Cần file phân bổ kế hoạch TVV trước khi mở lịch sử");
        return;
      }
      setLoadingId(id);
      setError(null);
      try {
        await ensureTarget();
        const dataset = await loadSalesDataset2027(id);
        applyDataset(dataset);
        toast.success(`Đã mở ${dataset.meta.filename}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Không mở được file lịch sử";
        setError(msg);
        toast.error(msg);
      } finally {
        setLoadingId(null);
      }
    },
    [needTargetFile, target, hasSavedTarget, ensureTarget, applyDataset],
  );

  const saveTargetOnly = useCallback(async () => {
    if (!target) {
      setError("Chọn file chỉ tiêu mới");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await uploadTarget2027(target);
      setTarget(res.target, res.savedTarget);
      setReplaceTarget(false);
      setTargetFile(null);
      toast.success(`Đã lưu chỉ tiêu ${res.savedTarget.filename}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Lưu chỉ tiêu thất bại";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [target, setTarget]);

  return (
    <div className="flex h-dvh flex-col overflow-auto bg-background">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-12">
        <p className="text-sm font-medium text-primary">ReportBTMH · 2027</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-foreground md:text-5xl">
          Báo cáo cửa hàng
        </h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Upload file phân bổ kế hoạch TVV (lưu lại) và file export Power BI. Các lần upload trước
          được lưu để mở lại nhanh.
        </p>

        <div className="mt-10 grid min-w-0 gap-5 md:grid-cols-2">
          <FileDrop
            label="Báo cáo Power BI"
            hint="File export DATA BI (.xlsx)"
            accept=".xlsx,.xls,.csv"
            file={sales}
            onFile={setSalesFile}
            icon={FileSpreadsheet}
            tone="primary"
          />

          {needTargetFile ? (
            <div className="flex min-w-0 flex-col gap-3">
              <FileDrop
                label={hasSavedTarget ? "Kế hoạch TVV mới" : "Kế hoạch TVV"}
                hint="phan_bo_ke_hoach_tu_van_vien.csv — sẽ được lưu lại"
                accept=".csv,.xlsx,.xls"
                file={target}
                onFile={setTargetFile}
                icon={Target}
                tone="coral"
              />
              {hasSavedTarget && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-auto max-w-full flex-col gap-0.5 py-2"
                  onClick={() => {
                    setReplaceTarget(false);
                    setTargetFile(null);
                  }}
                >
                  <span>Giữ file đang lưu</span>
                  <span
                    className="max-w-full truncate text-xs font-normal text-muted-foreground"
                    title={savedTarget?.filename}
                  >
                    {savedTarget?.filename}
                  </span>
                </Button>
              )}
            </div>
          ) : (
            <div className="soft-card flex w-full min-w-0 flex-col items-center justify-center gap-3 overflow-hidden px-6 py-10 text-center">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-coral-soft text-coral">
                <Target className="h-7 w-7" />
              </span>
              <div className="w-full min-w-0">
                <p className="font-medium text-foreground">Kế hoạch đã lưu</p>
                <p
                  className="mt-1 w-full min-w-0 truncate text-sm font-medium text-primary"
                  title={savedTarget?.filename}
                >
                  {savedTarget?.filename}
                </p>
                {savedTarget?.updatedAt && (
                  <p className="mt-1 text-xs text-muted-foreground" suppressHydrationWarning>
                    Cập nhật: {formatUpdatedAt(savedTarget.updatedAt)}
                  </p>
                )}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setReplaceTarget(true)}>
                Đổi file kế hoạch
              </Button>
            </div>
          )}
        </div>

        {history.length > 0 ? (
          <div className="soft-card mt-6 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border/60 px-5 py-3.5">
              <History className="h-4 w-4 text-primary" />
              <p className="text-sm font-semibold">Lịch sử upload</p>
              <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                {history.length}
              </span>
            </div>
            <ul className="divide-y divide-border/40">
              {history.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={loading || loadingId != null}
                    className="flex w-full cursor-pointer items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-lavender-soft/40 disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={() => void openHistoryItem(item.id)}
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lavender-soft text-primary">
                      <FileSpreadsheet className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-foreground">
                        {item.filename}
                      </span>
                      <span
                        className="mt-0.5 block text-xs text-muted-foreground"
                        suppressHydrationWarning
                      >
                        {formatUpdatedAt(item.uploadedAt)}
                        {item.storeCode ? ` · ${item.storeCode}` : ""}
                        {` · ${item.rowCount} dòng · ${formatDateRange(item.dates)}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-primary">
                      {loadingId === item.id ? "Đang mở…" : "Mở"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {error && (
          <p className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" disabled={!canSubmit || loading} onClick={submit}>
            <Upload className="h-4 w-4" />
            {loading ? "Đang xử lý…" : "Tạo báo cáo"}
          </Button>
          {needTargetFile && hasSavedTarget && target && (
            <Button size="lg" variant="outline" disabled={loading} onClick={saveTargetOnly}>
              Chỉ lưu kế hoạch
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
