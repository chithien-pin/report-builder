import { mkdir, readFile, readdir, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { randomUUID } from "crypto";

import { list, put } from "@vercel/blob";

import { DEFAULT_TRAN_BAO_CONFIG } from "./defaults";
import { parseSales2027 } from "./parse-sales";
import { parseTarget2027 } from "./parse-target";
import type {
  PersistedTarget2027,
  SalesDataset2027,
  SalesDatasetMeta2027,
  TranBaoConfig,
  VisitorCounts2027,
  VisitorGroupCounts2027,
} from "./types";

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN ?? "";
const USE_BLOB = Boolean(BLOB_TOKEN);

function isServerless(): boolean {
  return (
    process.env.VERCEL === "1" ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
    process.cwd().startsWith("/var/task")
  );
}

function resolveLocalCacheDir(): string {
  if (isServerless()) return path.join(os.tmpdir(), "reportbtmh-cache");
  return path.join(process.cwd(), ".cache");
}

const LOCAL_CACHE = resolveLocalCacheDir();

const TARGET_JSON_KEY = "report2027/persisted-target.json";
const TARGET_BIN_KEY = "report2027/persisted-target.bin";
const CONFIG_KEY = "report2027/tran-bao-config.json";
const VISITORS_KEY = "report2027/visitors.json";
const DATASET_INDEX_KEY = "report2027/datasets-index.json";
const MAX_DATASETS = 20;

function datasetKey(id: string) {
  return `report2027/datasets/${id}.json`;
}

function localPath(key: string): string {
  return path.join(LOCAL_CACHE, key.replace(/\//g, "__"));
}

async function ensureCache() {
  await mkdir(LOCAL_CACHE, { recursive: true });
}

function assertBlobOnVercel() {
  if (isServerless() && !USE_BLOB) {
    throw new Error(
      "Thiếu BLOB_READ_WRITE_TOKEN. Trên Vercel cần Blob Store + env BLOB_READ_WRITE_TOKEN.",
    );
  }
}

async function writeJsonBlob(key: string, payload: string) {
  await put(key, payload, {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    token: BLOB_TOKEN,
  });
}

async function writeBinBlob(key: string, buffer: Buffer) {
  await put(key, buffer, {
    access: "public",
    contentType: "application/octet-stream",
    addRandomSuffix: false,
    allowOverwrite: true,
    token: BLOB_TOKEN,
  });
}

async function readJsonBlob(key: string): Promise<unknown | null> {
  const { blobs } = await list({ prefix: key, limit: 5, token: BLOB_TOKEN });
  const hit = blobs.find((b) => b.pathname === key);
  if (!hit) return null;
  const res = await fetch(hit.url);
  if (!res.ok) return null;
  return res.json();
}

async function writeJson(key: string, data: unknown) {
  assertBlobOnVercel();
  const payload = JSON.stringify(data);
  if (USE_BLOB) {
    await writeJsonBlob(key, payload);
    return;
  }
  await ensureCache();
  await writeFile(localPath(key), payload, "utf-8");
}

async function readJson<T>(key: string): Promise<T | null> {
  if (USE_BLOB) {
    return ((await readJsonBlob(key)) as T | null) ?? null;
  }
  try {
    const raw = await readFile(localPath(key), "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function savePersistedTarget2027(
  targetBuffer: Buffer,
  filename: string,
): Promise<PersistedTarget2027> {
  const target = parseTarget2027(targetBuffer, filename);
  const persisted: PersistedTarget2027 = {
    filename,
    updatedAt: new Date().toISOString(),
    target,
  };
  await writeJson(TARGET_JSON_KEY, persisted);

  if (USE_BLOB) {
    await writeBinBlob(TARGET_BIN_KEY, targetBuffer);
  } else {
    await ensureCache();
    await writeFile(localPath(TARGET_BIN_KEY), targetBuffer);
  }

  return persisted;
}

export async function loadPersistedTarget2027(): Promise<PersistedTarget2027 | null> {
  return readJson<PersistedTarget2027>(TARGET_JSON_KEY);
}

function normalizeTranBaoConfig(raw: unknown): TranBaoConfig {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_TRAN_BAO_CONFIG };
  const obj = raw as Record<string, unknown>;
  if (Array.isArray(obj.productCodes)) {
    return {
      productCodes: obj.productCodes
        .filter((c): c is string => typeof c === "string")
        .map((c) => c.trim())
        .filter(Boolean),
    };
  }
  // Legacy AND-rule config is incompatible → reset
  return { ...DEFAULT_TRAN_BAO_CONFIG };
}

export async function loadTranBaoConfig(): Promise<TranBaoConfig> {
  const saved = await readJson<unknown>(CONFIG_KEY);
  if (!saved) return { ...DEFAULT_TRAN_BAO_CONFIG };
  return normalizeTranBaoConfig(saved);
}

export async function saveTranBaoConfig(config: TranBaoConfig): Promise<TranBaoConfig> {
  const normalized = normalizeTranBaoConfig(config);
  await writeJson(CONFIG_KEY, normalized);
  return normalized;
}

function normalizeGroups(
  raw: VisitorGroupCounts2027 | null | undefined,
): VisitorGroupCounts2027 | null {
  if (!raw) return null;
  const clean = (n: unknown) =>
    Number.isFinite(Number(n)) ? Math.max(0, Math.floor(Number(n))) : 0;
  return {
    g1: clean(raw.g1),
    g2: clean(raw.g2),
    g3: clean(raw.g3),
    g4: clean(raw.g4),
  };
}

export async function loadVisitorCounts(): Promise<VisitorCounts2027> {
  const saved = await readJson<VisitorCounts2027>(VISITORS_KEY);
  if (!saved) {
    return { byMonth: {}, groupsByMonth: {}, updatedAt: new Date().toISOString() };
  }
  return {
    byMonth: saved.byMonth ?? {},
    groupsByMonth: saved.groupsByMonth ?? {},
    updatedAt: saved.updatedAt ?? new Date().toISOString(),
  };
}

export async function saveVisitorCountsForMonth(
  month: string,
  counts: Record<string, number>,
): Promise<VisitorCounts2027> {
  const current = await loadVisitorCounts();
  const cleaned: Record<string, number> = {};
  for (const [date, value] of Object.entries(counts)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(value) && value >= 0) {
      cleaned[date] = Math.floor(value);
    }
  }
  current.byMonth[month] = cleaned;
  current.updatedAt = new Date().toISOString();
  await writeJson(VISITORS_KEY, current);
  return current;
}

export async function upsertVisitorCount(
  date: string,
  count: number | null,
  groups?: VisitorGroupCounts2027 | null,
): Promise<VisitorCounts2027> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("Ngày không hợp lệ");
  }
  const month = date.slice(0, 7);
  const current = await loadVisitorCounts();
  const monthMap = { ...(current.byMonth[month] ?? {}) };
  if (count == null) {
    delete monthMap[date];
  } else {
    monthMap[date] = Math.max(0, Math.floor(count));
  }
  current.byMonth[month] = monthMap;

  if (groups !== undefined) {
    const groupsMonth = { ...(current.groupsByMonth?.[month] ?? {}) };
    const normalized = normalizeGroups(groups);
    if (normalized == null) {
      delete groupsMonth[date];
    } else {
      groupsMonth[date] = normalized;
    }
    current.groupsByMonth = {
      ...(current.groupsByMonth ?? {}),
      [month]: groupsMonth,
    };
  }

  current.updatedAt = new Date().toISOString();
  await writeJson(VISITORS_KEY, current);
  return current;
}

async function loadDatasetIndex(): Promise<SalesDatasetMeta2027[]> {
  const saved = await readJson<SalesDatasetMeta2027[]>(DATASET_INDEX_KEY);
  return Array.isArray(saved) ? saved : [];
}

async function saveDatasetIndex(items: SalesDatasetMeta2027[]): Promise<void> {
  await writeJson(DATASET_INDEX_KEY, items);
}

export async function listSalesDatasets2027(): Promise<SalesDatasetMeta2027[]> {
  const index = await loadDatasetIndex();
  return [...index].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export async function loadSalesDataset2027(id: string): Promise<SalesDataset2027> {
  const data = await readJson<SalesDataset2027>(datasetKey(id));
  if (!data) throw new Error(`Dataset '${id}' không tồn tại`);
  // Dataset upload trước khi có laborFee → mặc định 0 (cần upload lại để có TIEN CONG BAN)
  data.sales = (data.sales ?? []).map((row) => ({
    ...row,
    laborFee: row.laborFee ?? 0,
  }));
  return data;
}

export async function saveSalesDataset2027(opts: {
  buffer: Buffer;
  filename: string;
}): Promise<SalesDataset2027> {
  const parsed = parseSales2027(opts.buffer, opts.filename);
  const id = randomUUID();
  const meta: SalesDatasetMeta2027 = {
    id,
    filename: opts.filename,
    uploadedAt: new Date().toISOString(),
    rowCount: parsed.rows.length,
    dates: parsed.dates,
    storeCode: parsed.storeCode,
  };
  const dataset: SalesDataset2027 = {
    meta,
    sales: parsed.rows,
    productCatalog: parsed.productCatalog,
  };

  await writeJson(datasetKey(id), dataset);

  const index = await loadDatasetIndex();
  const next = [meta, ...index.filter((d) => d.filename !== meta.filename)].slice(
    0,
    MAX_DATASETS,
  );
  // Drop oldest extras from storage best-effort (local only; blob overwrite is fine)
  const keep = new Set(next.map((d) => d.id));
  for (const old of index) {
    if (!keep.has(old.id) && !USE_BLOB) {
      try {
        const { unlink } = await import("fs/promises");
        await unlink(localPath(datasetKey(old.id)));
      } catch {
        // ignore
      }
    }
  }
  await saveDatasetIndex(next);
  return dataset;
}

/** Local fallback: scan cache if index missing (dev recovery). */
export async function ensureDatasetIndexFromDisk(): Promise<SalesDatasetMeta2027[]> {
  const existing = await loadDatasetIndex();
  if (existing.length > 0 || USE_BLOB) return existing;
  try {
    await ensureCache();
    const files = await readdir(LOCAL_CACHE);
    const metas: SalesDatasetMeta2027[] = [];
    for (const file of files) {
      if (!file.startsWith("report2027__datasets__") || !file.endsWith(".json")) continue;
      try {
        const raw = await readFile(path.join(LOCAL_CACHE, file), "utf-8");
        const data = JSON.parse(raw) as SalesDataset2027;
        if (data?.meta?.id) metas.push(data.meta);
      } catch {
        // skip
      }
    }
    metas.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
    if (metas.length) await saveDatasetIndex(metas);
    return metas;
  } catch {
    return existing;
  }
}
