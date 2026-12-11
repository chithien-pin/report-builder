import type { GroupId, SalesRow2027, TranBaoConfig } from "./types";
import { GROUP_SL_KH_UNIT, GROUP_SL_PAYROLL_UNIT } from "./types";

const Y_BST_LINES = new Set(["PC Ý 10K", "PC Ý 18K", "BST"]);

/** Điều kiện BI: Dòng sản phẩm = 24K Quà tặng ∧ CHUNG_LOAI = Miếng vàng. */
export const TRAN_BAO_PRODUCT_LINE = "24K Quà tặng";
export const TRAN_BAO_PRODUCT_TYPE = "Miếng vàng";

export function isTranBaoProduct(row: SalesRow2027): boolean {
  const line = row.productLine.trim().normalize("NFC");
  const type = row.productType.trim().normalize("NFC");
  return line === TRAN_BAO_PRODUCT_LINE && type === TRAN_BAO_PRODUCT_TYPE;
}

export function matchesTranBao(row: SalesRow2027, config: TranBaoConfig): boolean {
  if (isTranBaoProduct(row)) return true;
  if (!config.productCodes.length) return false;
  const code = row.productCode.trim().normalize("NFC");
  if (!code) return false;
  return config.productCodes.some((c) => c.trim().normalize("NFC") === code);
}

/**
 * Assign exactly one group, or null to exclude.
 * Order: Trân Bảo → Vàng TT → Bạc TT → vàng ta → Ý+BST → Tây khác → Hỗn hợp.
 */
export function classifyRow(row: SalesRow2027, config: TranBaoConfig): GroupId | null {
  if (matchesTranBao(row, config)) return "tran-bao";

  const cat = row.productCategory.trim().normalize("NFC");
  const line = row.productLine.trim().normalize("NFC");

  if (cat === "Vàng tích lũy") return "vang-tt";
  if (cat === "Bạc tích lũy") return "bac-tt";
  if (cat === "TS vàng ta") return "vang-ta";

  if (Y_BST_LINES.has(line)) return "y-bst";

  if (cat === "TS vàng tây" || cat === "BST") return "vang-tay";
  if (cat === "Hỗn hợp" || cat === "Hỗn Hợp") return "hon-hop";

  return null;
}

export function metricsForRow(
  row: SalesRow2027,
  groupId: GroupId,
): { revenue: number; slKh: number; slPayroll: number; laborFee: number } {
  const revenue = row.netRevenue;
  const laborFee = row.laborFee ?? 0;
  const slKhUnit = GROUP_SL_KH_UNIT[groupId];
  const slPayrollUnit = GROUP_SL_PAYROLL_UNIT[groupId];
  const slKh = slKhUnit === "chi" ? row.goldWeight : row.quantity;
  const slPayroll = slPayrollUnit === "chi" ? row.goldWeight : row.quantity;
  return { revenue, slKh, slPayroll, laborFee };
}

/** MA HANG thỏa điều kiện Trân Bảo trong data. */
export function suggestDefaultTranBaoCodes(rows: SalesRow2027[]): string[] {
  const codes = new Set<string>();
  for (const row of rows) {
    if (!isTranBaoProduct(row)) continue;
    const code = row.productCode.trim();
    if (code) codes.add(code);
  }
  return [...codes].sort((a, b) => a.localeCompare(b, "vi"));
}

/** Cấu hình Trân Bảo tự sinh từ data BI (áp dụng khi có SP thỏa điều kiện). */
export function buildAutoTranBaoConfig(rows: SalesRow2027[]): TranBaoConfig {
  return { productCodes: suggestDefaultTranBaoCodes(rows) };
}

export function sameTranBaoCodes(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].map((c) => c.trim()).sort();
  const sb = [...b].map((c) => c.trim()).sort();
  return sa.every((c, i) => c === sb[i]);
}
