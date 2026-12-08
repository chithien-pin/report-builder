import Papa from "papaparse";
import * as XLSX from "xlsx";

import { parseVnNumber } from "./parse-helpers";
import {
  emptyGroupMetrics,
  emptyMetrics,
  type EmployeePlan2027,
  type GroupId,
  type GroupMetrics,
  type TargetData2027,
} from "./types";

const CORE_LABEL_TO_GROUP: { pattern: RegExp; id: GroupId }[] = [
  { pattern: /vàng\s*tt|vang\s*tt/i, id: "vang-tt" },
  { pattern: /bạc\s*tt|bac\s*tt/i, id: "bac-tt" },
  { pattern: /trang\s*sức\s*vàng\s*ta|trang\s*suc\s*vang\s*ta/i, id: "vang-ta" },
  { pattern: /ý\s*\+?\s*bst|y\s*\+?\s*bst/i, id: "y-bst" },
  { pattern: /vàng\s*tây\s*khác|vang\s*tay\s*khac/i, id: "vang-tay" },
  { pattern: /hỗn\s*hợp|hon\s*hop/i, id: "hon-hop" },
];

function matrixFromBuffer(content: Buffer | ArrayBuffer | string, filename: string): string[][] {
  const lower = filename.toLowerCase();
  let text: string;
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const buf =
      typeof content === "string"
        ? content
        : content instanceof ArrayBuffer
          ? Buffer.from(content)
          : content;
    const wb = XLSX.read(buf, { type: typeof content === "string" ? "string" : "buffer" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    text = XLSX.utils.sheet_to_csv(ws);
  } else if (typeof content === "string") {
    text = content;
  } else if (typeof Buffer !== "undefined" && Buffer.isBuffer(content)) {
    text = content.toString("utf-8");
  } else {
    text = new TextDecoder("utf-8").decode(content as ArrayBuffer);
  }
  return Papa.parse<string[]>(text, { header: false, skipEmptyLines: false }).data as string[][];
}

function findHeaderRows(matrix: string[][]): number[] {
  const idxs: number[] = [];
  for (let i = 0; i < matrix.length; i++) {
    const joined = (matrix[i] ?? []).join("|").toLowerCase();
    if (joined.includes("mã nhân viên") || joined.includes("ma nhan vien")) {
      idxs.push(i);
    }
  }
  return idxs;
}

function mapCoreColumns(header: string[]): {
  codeIdx: number;
  nameIdx: number;
  dt: Partial<Record<GroupId, number>>;
  slKh: Partial<Record<GroupId, number>>;
  slPayroll: Partial<Record<GroupId, number>>;
} {
  const codeIdx = header.findIndex((h) => /mã nhân|ma nhan/i.test(h));
  const nameIdx = header.findIndex((h) => /tên nhân|ten nhan/i.test(h));
  const dt: Partial<Record<GroupId, number>> = {};
  const slKh: Partial<Record<GroupId, number>> = {};
  const slPayroll: Partial<Record<GroupId, number>> = {};

  for (let i = 0; i < header.length; i++) {
    const h = header[i] ?? "";
    if (/^tổng$/i.test(h.trim()) || /tổng\s*$/i.test(h.trim())) continue;
    const isDt = /^dt\s*kh/i.test(h) || /doanh\s*thu\s*kh/i.test(h);
    const isSlPayroll = /sl\s*tính\s*lương|san\s*luong\s*tinh\s*luong|tính\s*lương/i.test(h);
    const isSlKh = /^sl\s*kh/i.test(h) || (/sản\s*lượng\s*kh|san\s*luong\s*kh/i.test(h) && !isSlPayroll);

    let groupId: GroupId | null = null;
    for (const m of CORE_LABEL_TO_GROUP) {
      if (m.pattern.test(h)) {
        groupId = m.id;
        break;
      }
    }
    if (!groupId) continue;

    if (isDt) dt[groupId] = i;
    else if (isSlPayroll) slPayroll[groupId] = i;
    else if (isSlKh) slKh[groupId] = i;
  }

  return { codeIdx, nameIdx, dt, slKh, slPayroll };
}

function readGroupMetrics(
  row: string[],
  cols: {
    dt: Partial<Record<GroupId, number>>;
    slKh: Partial<Record<GroupId, number>>;
    slPayroll: Partial<Record<GroupId, number>>;
  },
): GroupMetrics {
  const metrics = emptyGroupMetrics();
  for (const id of Object.keys(metrics) as GroupId[]) {
    if (id === "tran-bao") continue;
    metrics[id] = {
      revenue: cols.dt[id] != null ? parseVnNumber(String(row[cols.dt[id]!] ?? "0")) : 0,
      slKh: cols.slKh[id] != null ? parseVnNumber(String(row[cols.slKh[id]!] ?? "0")) : 0,
      slPayroll:
        cols.slPayroll[id] != null ? parseVnNumber(String(row[cols.slPayroll[id]!] ?? "0")) : 0,
      laborFee: 0,
    };
  }
  return metrics;
}

function mapTranBaoColumns(header: string[]): {
  codeIdx: number;
  nameIdx: number;
  revenueIdx: number;
  slKhIdx: number;
  slPayrollIdx: number;
} {
  const codeIdx = header.findIndex((h) => /mã nhân|ma nhan/i.test(h));
  const nameIdx = header.findIndex((h) => /tên nhân|ten nhan/i.test(h));
  let revenueIdx = -1;
  let slKhIdx = -1;
  let slPayrollIdx = -1;
  for (let i = 0; i < header.length; i++) {
    const h = header[i] ?? "";
    if (/doanh\s*thu/i.test(h)) revenueIdx = i;
    else if (/tính\s*lương|tinh\s*luong|kh\s*tl/i.test(h)) slPayrollIdx = i;
    else if (/sản\s*lượng|san\s*luong/i.test(h)) slKhIdx = i;
  }
  return { codeIdx, nameIdx, revenueIdx, slKhIdx, slPayrollIdx };
}

function extractPlanMonth(matrix: string[][]): string | null {
  for (let i = 0; i < Math.min(matrix.length, 30); i++) {
    const joined = (matrix[i] ?? []).join(" ");
    const m = joined.match(/tháng\s*(\d{1,2})(?:\s*\/?\s*(\d{4}))?/i);
    if (m) {
      const month = Number(m[1]);
      const year = m[2] ? Number(m[2]) : new Date().getFullYear();
      if (month >= 1 && month <= 12) {
        return `${year}-${String(month).padStart(2, "0")}`;
      }
    }
  }
  return null;
}

function findRowByCode(matrix: string[][], start: number, end: number, code: string): string[] | null {
  const needle = code.toUpperCase();
  for (let i = start; i < end; i++) {
    const first = String(matrix[i]?.[0] ?? "")
      .trim()
      .toUpperCase();
    if (first === needle) return (matrix[i] ?? []).map((c) => String(c ?? ""));
  }
  return null;
}

/**
 * Parse phan_bo_ke_hoach_tu_van_vien.csv (2 blocks: 6 groups + Trân Bảo).
 * Works in Node (Buffer) and browser (ArrayBuffer / string).
 */
export function parseTarget2027(
  content: Buffer | ArrayBuffer | string,
  filename: string,
): TargetData2027 {
  const matrix = matrixFromBuffer(content, filename);
  const headers = findHeaderRows(matrix);
  if (headers.length === 0) {
    throw new Error("Không tìm thấy header 'Mã nhân viên' trong file target");
  }

  const planMonth = extractPlanMonth(matrix);
  const block1HeaderIdx = headers[0];
  const block1Header = (matrix[block1HeaderIdx] ?? []).map((c) => String(c ?? "").trim());
  const coreCols = mapCoreColumns(block1Header);

  const block2HeaderIdx = headers[1] ?? -1;
  const block2End = matrix.length;
  const block1End = block2HeaderIdx > 0 ? block2HeaderIdx : block2End;

  const employeesByCode = new Map<string, EmployeePlan2027>();

  for (let r = block1HeaderIdx + 1; r < block1End; r++) {
    const row = matrix[r] ?? [];
    const first = String(row[0] ?? "").trim().toUpperCase();
    if (!first) continue;
    if (first === "TỔNG" || first === "TONG" || first === "KH CH" || first.startsWith("%")) break;

    const code =
      coreCols.codeIdx >= 0 ? String(row[coreCols.codeIdx] ?? "").trim() : String(row[0] ?? "").trim();
    const name =
      coreCols.nameIdx >= 0 ? String(row[coreCols.nameIdx] ?? "").trim() : String(row[1] ?? "").trim();
    if (!code || !name) continue;

    employeesByCode.set(code, {
      code,
      name,
      groups: readGroupMetrics(
        row.map((c) => String(c ?? "")),
        coreCols,
      ),
    });
  }

  const khCh = findRowByCode(matrix, block1HeaderIdx + 1, block1End, "KH CH");
  const store = emptyGroupMetrics();
  if (khCh) {
    Object.assign(store, readGroupMetrics(khCh, coreCols));
  } else {
    const tong = findRowByCode(matrix, block1HeaderIdx + 1, block1End, "TỔNG");
    if (tong) Object.assign(store, readGroupMetrics(tong, coreCols));
  }

  // Block 2 — Trân Bảo
  if (block2HeaderIdx >= 0) {
    const tbHeader = (matrix[block2HeaderIdx] ?? []).map((c) => String(c ?? "").trim());
    const tbCols = mapTranBaoColumns(tbHeader);

    for (let r = block2HeaderIdx + 1; r < block2End; r++) {
      const row = matrix[r] ?? [];
      const first = String(row[0] ?? "").trim().toUpperCase();
      if (!first) continue;
      if (first === "TỔNG" || first === "TONG" || first === "KH TB" || first.startsWith("%")) break;

      const code =
        tbCols.codeIdx >= 0 ? String(row[tbCols.codeIdx] ?? "").trim() : String(row[0] ?? "").trim();
      if (!code) continue;

      const emp =
        employeesByCode.get(code) ??
        ({
          code,
          name:
            tbCols.nameIdx >= 0
              ? String(row[tbCols.nameIdx] ?? "").trim()
              : String(row[1] ?? "").trim(),
          groups: emptyGroupMetrics(),
        } satisfies EmployeePlan2027);

      emp.groups["tran-bao"] = {
        revenue:
          tbCols.revenueIdx >= 0 ? parseVnNumber(String(row[tbCols.revenueIdx] ?? "0")) : 0,
        slKh: tbCols.slKhIdx >= 0 ? parseVnNumber(String(row[tbCols.slKhIdx] ?? "0")) : 0,
        slPayroll:
          tbCols.slPayrollIdx >= 0 ? parseVnNumber(String(row[tbCols.slPayrollIdx] ?? "0")) : 0,
        laborFee: 0,
      };
      employeesByCode.set(code, emp);
    }

    const khTb = findRowByCode(matrix, block2HeaderIdx + 1, block2End, "KH TB");
    const tbSource =
      khTb ?? findRowByCode(matrix, block2HeaderIdx + 1, block2End, "TỔNG") ?? null;
    if (tbSource) {
      store["tran-bao"] = {
        revenue:
          tbCols.revenueIdx >= 0 ? parseVnNumber(String(tbSource[tbCols.revenueIdx] ?? "0")) : 0,
        slKh: tbCols.slKhIdx >= 0 ? parseVnNumber(String(tbSource[tbCols.slKhIdx] ?? "0")) : 0,
        slPayroll:
          tbCols.slPayrollIdx >= 0
            ? parseVnNumber(String(tbSource[tbCols.slPayrollIdx] ?? "0"))
            : 0,
        laborFee: 0,
      };
    }
  }

  if (employeesByCode.size === 0) {
    throw new Error("Không tìm thấy nhân viên trong file target");
  }

  // Ensure every employee has a Trân Bảo slot
  for (const emp of employeesByCode.values()) {
    if (!emp.groups["tran-bao"]) emp.groups["tran-bao"] = emptyMetrics();
  }

  return {
    planMonth,
    store: { groups: store },
    employees: [...employeesByCode.values()],
  };
}
