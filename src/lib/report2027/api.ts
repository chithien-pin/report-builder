import type {
  ProductCatalogItem2027,
  SalesDatasetMeta2027,
  SalesRow2027,
  SavedTarget2027Meta,
  TargetData2027,
  TranBaoConfig,
  VisitorGroupCounts2027,
} from "./types";

export type SalesDatasetPayload = {
  meta: SalesDatasetMeta2027;
  productCatalog: ProductCatalogItem2027[];
  sales: SalesRow2027[];
};

async function readJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  }
  return data;
}

export async function fetchSavedTarget2027(): Promise<{
  savedTarget: SavedTarget2027Meta | null;
  target: TargetData2027 | null;
}> {
  const res = await fetch("/api/report-2027/target");
  return readJson(res);
}

export async function uploadTarget2027(file: File): Promise<{
  savedTarget: SavedTarget2027Meta;
  target: TargetData2027;
}> {
  const form = new FormData();
  form.append("target", file);
  const res = await fetch("/api/report-2027/target", { method: "POST", body: form });
  return readJson(res);
}

export async function fetchTranBaoConfig(): Promise<TranBaoConfig> {
  const res = await fetch("/api/report-2027/config");
  const data = await readJson<{ config: TranBaoConfig }>(res);
  return data.config;
}

export async function saveTranBaoConfigApi(config: TranBaoConfig): Promise<TranBaoConfig> {
  const res = await fetch("/api/report-2027/config", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ config }),
  });
  const data = await readJson<{ config: TranBaoConfig }>(res);
  return data.config;
}

export type VisitorsMonthPayload = {
  counts: Record<string, number>;
  groups: Record<string, VisitorGroupCounts2027>;
};

export async function fetchVisitors2027(month: string): Promise<VisitorsMonthPayload> {
  const res = await fetch(`/api/report-2027/visitors?month=${encodeURIComponent(month)}`);
  const data = await readJson<{
    counts?: Record<string, number>;
    groups?: Record<string, VisitorGroupCounts2027>;
  }>(res);
  return {
    counts: data.counts ?? {},
    groups: data.groups ?? {},
  };
}

export async function saveVisitorDay2027(
  date: string,
  count: number | null,
  groups: VisitorGroupCounts2027 | null,
): Promise<VisitorsMonthPayload> {
  const res = await fetch("/api/report-2027/visitors", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date, count, groups }),
  });
  const data = await readJson<{
    counts?: Record<string, number>;
    groups?: Record<string, VisitorGroupCounts2027>;
  }>(res);
  return {
    counts: data.counts ?? {},
    groups: data.groups ?? {},
  };
}

export async function fetchSalesDatasets2027(): Promise<SalesDatasetMeta2027[]> {
  const res = await fetch("/api/report-2027/datasets");
  const data = await readJson<{ datasets: SalesDatasetMeta2027[] }>(res);
  return data.datasets ?? [];
}

export async function uploadSalesDataset2027(file: File): Promise<SalesDatasetPayload> {
  const form = new FormData();
  form.append("sales", file);
  const res = await fetch("/api/report-2027/datasets", { method: "POST", body: form });
  const data = await readJson<{ dataset: SalesDatasetPayload }>(res);
  return data.dataset;
}

export async function loadSalesDataset2027(id: string): Promise<SalesDatasetPayload> {
  const res = await fetch(`/api/report-2027/datasets/${encodeURIComponent(id)}`);
  const data = await readJson<{ dataset: SalesDatasetPayload }>(res);
  return data.dataset;
}
