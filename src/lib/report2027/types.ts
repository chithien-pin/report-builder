/** Product group keys used throughout báo cáo 2027. */
export type GroupId =
  | "vang-tt"
  | "bac-tt"
  | "vang-ta"
  | "y-bst"
  | "vang-tay"
  | "hon-hop"
  | "tran-bao";

export const CORE_GROUP_IDS: GroupId[] = [
  "vang-tt",
  "bac-tt",
  "vang-ta",
  "y-bst",
  "vang-tay",
  "hon-hop",
];

export const ALL_GROUP_IDS: GroupId[] = [...CORE_GROUP_IDS, "tran-bao"];

export const GROUP_LABELS: Record<GroupId, string> = {
  "vang-tt": "Vàng TT",
  "bac-tt": "Bạc TT",
  "vang-ta": "Trang sức vàng ta",
  "y-bst": "TS Ý+BST",
  "vang-tay": "TS vàng Tây Khác",
  "hon-hop": "Hỗn Hợp",
  "tran-bao": "Trân Bảo",
};

/** Planned qty unit for SL KH; payroll qty may differ for vàng ta / Trân Bảo. */
export type SlUnit = "chi" | "chiec";

export const GROUP_SL_KH_UNIT: Record<GroupId, SlUnit> = {
  "vang-tt": "chi",
  "bac-tt": "chi",
  "vang-ta": "chiec",
  "y-bst": "chiec",
  "vang-tay": "chiec",
  "hon-hop": "chiec",
  "tran-bao": "chiec",
};

export const GROUP_SL_PAYROLL_UNIT: Record<GroupId, SlUnit> = {
  "vang-tt": "chi",
  "bac-tt": "chi",
  "vang-ta": "chi",
  "y-bst": "chiec",
  "vang-tay": "chiec",
  "hon-hop": "chiec",
  "tran-bao": "chi",
};

export interface MetricTriple {
  revenue: number;
  slKh: number;
  slPayroll: number;
  /** TIEN CONG BAN — dùng cho hoa hồng TS vàng ta */
  laborFee: number;
}

export type GroupMetrics = Record<GroupId, MetricTriple>;

export function emptyMetrics(): MetricTriple {
  return { revenue: 0, slKh: 0, slPayroll: 0, laborFee: 0 };
}

export function emptyGroupMetrics(): GroupMetrics {
  return {
    "vang-tt": emptyMetrics(),
    "bac-tt": emptyMetrics(),
    "vang-ta": emptyMetrics(),
    "y-bst": emptyMetrics(),
    "vang-tay": emptyMetrics(),
    "hon-hop": emptyMetrics(),
    "tran-bao": emptyMetrics(),
  };
}

export interface SalesRow2027 {
  date: string; // YYYY-MM-DD
  productLine: string;
  productCategory: string;
  productGroup: string; // NHOM HANG
  productType: string; // CHUNG_LOAI
  employeeCode: string;
  employeeName: string;
  orderId: string | null;
  productCode: string;
  productName: string;
  quantity: number; // SO LUONG
  goldWeight: number; // TRONG LUONG VANG (fallback TONG TRONG LUONG)
  netRevenue: number; // DOANH THU THUAN
  laborFee: number; // TIEN CONG BAN
}

export interface EmployeeGroupPlan {
  revenue: number;
  slKh: number;
  slPayroll: number;
}

export interface EmployeePlan2027 {
  code: string;
  name: string;
  groups: GroupMetrics;
}

export interface StorePlan2027 {
  groups: GroupMetrics;
}

export interface TargetData2027 {
  planMonth: string | null; // YYYY-MM
  store: StorePlan2027;
  employees: EmployeePlan2027[];
}

export interface SavedTarget2027Meta {
  filename: string;
  updatedAt: string;
  planMonth: string | null;
  employeeCount: number;
}

export interface PersistedTarget2027 {
  filename: string;
  updatedAt: string;
  target: TargetData2027;
}

/**
 * Trân Bảo: ưu tiên rule BI (24K Quà tặng ∩ Miếng vàng).
 * `productCodes` đồng bộ tự động từ data (và cho phép bổ sung tay).
 */
export interface TranBaoConfig {
  productCodes: string[];
}

export interface ProductCatalogItem2027 {
  code: string;
  name: string;
}

export interface SalesDatasetMeta2027 {
  id: string;
  filename: string;
  uploadedAt: string;
  rowCount: number;
  dates: string[];
  storeCode: string | null;
}

export interface SalesDataset2027 {
  meta: SalesDatasetMeta2027;
  sales: SalesRow2027[];
  productCatalog: ProductCatalogItem2027[];
}

/** Số nhóm khách theo quy mô (1 / cặp / 3 / 4+). */
export interface VisitorGroupCounts2027 {
  g1: number;
  g2: number;
  g3: number;
  g4: number;
}

export interface VisitorCounts2027 {
  /** YYYY-MM → date → tổng lượt khách (input cũ) */
  byMonth: Record<string, Record<string, number>>;
  /** YYYY-MM → date → số nhóm theo quy mô */
  groupsByMonth?: Record<string, Record<string, VisitorGroupCounts2027>>;
  updatedAt: string;
}

export function sumVisitorGroups(
  groups: VisitorGroupCounts2027 | null | undefined,
): number | null {
  if (!groups) return null;
  return groups.g1 + groups.g2 + groups.g3 + groups.g4;
}

export function estimateVisitorHeadcount(
  groups: VisitorGroupCounts2027 | null | undefined,
): number | null {
  if (!groups) return null;
  return groups.g1 * 1 + groups.g2 * 2 + groups.g3 * 3 + groups.g4 * 4;
}

export interface MetricProgress {
  actualDay: number;
  targetDay: number;
  pctDay: number | null;
  actualMtd: number;
  targetMonth: number;
  pctMonth: number | null;
  remaining: number;
  projectedPct: number | null;
}

export interface GroupSummaryRow {
  groupId: GroupId | "total" | "total-plus-tb";
  label: string;
  revenue: MetricProgress;
  slKh: MetricProgress;
  slPayroll: MetricProgress;
  share: number | null;
}

export interface EmployeeGroupActual {
  revenue: number;
  slKh: number;
  slPayroll: number;
  laborFee: number;
  targetRevenue: number;
  targetSlKh: number;
  targetSlPayroll: number;
  pctRevenue: number | null;
  pctSlKh: number | null;
  pctSlPayroll: number | null;
  remainingRevenue: number;
  projectedPctRevenue: number | null;
}

export interface EmployeeSummaryRow {
  code: string;
  name: string;
  groups: Record<GroupId, EmployeeGroupActual>;
  totalRevenue: number;
  totalTargetRevenue: number;
  pctRevenue: number | null;
  remainingRevenue: number;
  projectedPctRevenue: number | null;
}

export interface CrAuvUpt {
  invoices: number;
  visitors: number | null;
  /** Tổng số nhóm đã nhập (g1+g2+g3+g4) */
  groupVisitors: number | null;
  items: number;
  revenue: number;
  cr: number | null;
  /** CR = HĐ / tổng số nhóm */
  crGroup: number | null;
  auv: number | null;
  upt: number | null;
}

export interface TopProductRow {
  productCode: string;
  productName: string;
  groupId: GroupId;
  quantity: number;
  revenue: number;
}

export interface DailyRow2027 {
  date: string;
  revenue: number;
  slKh: number;
  invoices: number;
  visitors: number | null;
  byGroup: GroupMetrics;
}

export interface ReportSnapshot2027 {
  reportDate: string;
  planMonth: string;
  daysInMonth: number;
  dayOfMonth: number;
  daysRemaining: number;
  storeCode: string | null;
  summary: GroupSummaryRow[];
  employees: EmployeeSummaryRow[];
  crDay: CrAuvUpt;
  crMtd: CrAuvUpt;
  topProducts: TopProductRow[];
  daily: DailyRow2027[];
  productCatalog: ProductCatalogItem2027[];
}
