import Papa from "papaparse";
import * as XLSX from "xlsx";

import { parseDateCell, pick, toNumber } from "./parse-helpers";
import type { ProductCatalogItem2027, SalesRow2027 } from "./types";

function rowsFromWorkbook(content: ArrayBuffer | Buffer, filename: string): Record<string, unknown>[] {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".csv")) {
    const text =
      typeof Buffer !== "undefined" && Buffer.isBuffer(content)
        ? content.toString("utf-8")
        : new TextDecoder("utf-8").decode(content as ArrayBuffer);
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
    });
    if (parsed.errors[0]) throw new Error(parsed.errors[0].message);
    return parsed.data;
  }

  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const wb = XLSX.read(content, { type: "array", cellDates: false });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(ws, { defval: null, raw: true });
  }

  throw new Error("File báo cáo phải là CSV hoặc XLSX");
}

/**
 * Parse Power BI export. Skips Total / filter note rows (no valid Ngay).
 * Works in browser (ArrayBuffer) and Node (Buffer).
 */
export function parseSales2027(
  content: ArrayBuffer | Buffer,
  filename: string,
): {
  rows: SalesRow2027[];
  dates: string[];
  storeCode: string | null;
  productCatalog: ProductCatalogItem2027[];
} {
  const rawRows = rowsFromWorkbook(content, filename);
  const sales: SalesRow2027[] = [];
  let storeCode: string | null = null;

  for (const row of rawRows) {
    const date = parseDateCell(pick(row, "Ngay", "Ngày", "NGAY", "Date"));
    if (!date) continue;

    const productLine = String(pick(row, "Dòng sản phẩm", "Dong san pham", "Dòng SP") ?? "").trim();
    const productCategory = String(
      pick(row, "Danh mục sản phẩm", "Danh muc san pham", "DANH MUC SAN PHAM") ?? "",
    ).trim();
    if (!productLine && !productCategory) continue;
    if (productLine.toLowerCase() === "total" || productCategory.toLowerCase() === "total") continue;

    const productGroup = String(pick(row, "NHOM HANG", "Nhóm hàng", "Nhom hang") ?? "").trim();
    const productType = String(pick(row, "CHUNG_LOAI", "Chủng loại", "Chung loai") ?? "").trim();

    const orderRaw = pick(row, "ID PT", "ID_PT");
    const orderId = orderRaw != null && String(orderRaw).trim() ? String(orderRaw).trim() : null;

    const employeeCode = String(pick(row, "MA NV QUAY", "Mã NV quầy", "Ma NV quay") ?? "").trim();
    const employeeName =
      String(pick(row, "TEN NV QUAY", "Tên NV quầy", "Ten NV quay") ?? "").trim() || "Không xác định";

    const productCodeRaw = pick(row, "MA HANG", "Mã hàng", "Ma hang");
    const productCode =
      productCodeRaw != null && String(productCodeRaw).trim() ? String(productCodeRaw).trim() : "";
    const productNameRaw = pick(row, "TEN HANG", "Tên hàng", "Ten hang");
    const productName =
      productNameRaw != null && String(productNameRaw).trim()
        ? String(productNameRaw).trim()
        : productCode || productLine;

    const quantity = toNumber(pick(row, "SO LUONG", "Số lượng", "So luong"));
    const goldWeightRaw = toNumber(pick(row, "TRONG LUONG VANG", "Trọng lượng vàng"));
    const totalWeight = toNumber(pick(row, "TONG TRONG LUONG", "Tổng trọng lượng"));
    const goldWeight = goldWeightRaw || totalWeight;

    const netRevenue = toNumber(pick(row, "DOANH THU THUAN", "Doanh thu thuần", "Doanh thu thuan"));
    const laborFee = toNumber(
      pick(row, "TIEN CONG BAN", "Tiền công bán", "Tien cong ban", "TIỀN CÔNG BÁN"),
    );

    if (!storeCode) {
      const sc = pick(row, "Ma CH", "Mã CH", "MA CH");
      if (sc) storeCode = String(sc);
    }

    sales.push({
      date,
      productLine: productLine || productCategory || "Khác",
      productCategory: productCategory || "Khác",
      productGroup,
      productType,
      employeeCode,
      employeeName,
      orderId,
      productCode,
      productName,
      quantity,
      goldWeight,
      netRevenue,
      laborFee,
    });
  }

  if (sales.length === 0) {
    throw new Error("Không tìm thấy dòng bán hàng hợp lệ (cần cột Ngay)");
  }

  const dates = [...new Set(sales.map((r) => r.date))].sort();
  const byCode = new Map<string, string>();
  for (const row of sales) {
    const code = row.productCode.trim();
    if (!code) continue;
    if (!byCode.has(code)) byCode.set(code, row.productName || code);
  }
  const productCatalog: ProductCatalogItem2027[] = [...byCode.entries()]
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.code.localeCompare(b.code, "vi"));

  return { rows: sales, dates, storeCode, productCatalog };
}
