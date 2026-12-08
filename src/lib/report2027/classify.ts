import type { GroupId, SalesRow2027, TranBaoConfig } from "./types";
import { GROUP_SL_KH_UNIT, GROUP_SL_PAYROLL_UNIT } from "./types";

const Y_BST_LINES = new Set(["PC Ý 10K", "PC Ý 18K", "BST"]);

export function matchesTranBao(row: SalesRow2027, config: TranBaoConfig): boolean {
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

/** Gợi ý mặc định cũ: QT24 ∩ Miếng vàng → danh sách MA HANG có trong data. */
export function suggestDefaultTranBaoCodes(rows: SalesRow2027[]): string[] {
  const codes = new Set<string>();
  for (const row of rows) {
    if (row.productGroup.trim() === "QT24" && row.productType.trim() === "Miếng vàng") {
      const code = row.productCode.trim();
      if (code) codes.add(code);
    }
  }
  return [...codes].sort((a, b) => a.localeCompare(b, "vi"));
}
