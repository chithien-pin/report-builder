import { classifyRow, metricsForRow } from "./classify";
import {
  ALL_GROUP_IDS,
  GROUP_LABELS,
  type DailyRow2027,
  type EmployeeSummaryRow,
  type GroupId,
  type GroupSummaryRow,
  type SalesRow2027,
  type TopProductRow,
  type TranBaoConfig,
} from "./types";

export type DayEmployeeSlice = {
  code: string;
  name: string;
  revenue: number;
  slKh: number;
  invoices: number;
};

export type DayGroupSlice = {
  groupId: GroupId;
  label: string;
  revenue: number;
  slKh: number;
  slPayroll: number;
};

export type DayDetail2027 = {
  date: string;
  revenue: number;
  slKh: number;
  invoices: number;
  visitors: number | null;
  groups: DayGroupSlice[];
  employees: DayEmployeeSlice[];
};

export type GroupEmployeeProductSlice = {
  productCode: string;
  productName: string;
  quantity: number;
  goldWeight: number;
  revenue: number;
};

export type GroupEmployeeSlice = {
  code: string;
  name: string;
  revenue: number;
  slKh: number;
  slPayroll: number;
  targetRevenue: number;
  pctRevenue: number | null;
  products: GroupEmployeeProductSlice[];
};

export type GroupDaySlice = {
  date: string;
  revenue: number;
  slKh: number;
  slPayroll: number;
};

export type GroupDetail2027 = {
  row: GroupSummaryRow;
  employees: GroupEmployeeSlice[];
  daily: GroupDaySlice[];
  products: TopProductRow[];
};

export function buildDayDetail2027(opts: {
  date: string;
  dailyRow: DailyRow2027 | null;
  sales: SalesRow2027[];
  tranBaoConfig: TranBaoConfig;
}): DayDetail2027 {
  const { date, dailyRow, sales, tranBaoConfig } = opts;
  const daySales = sales.filter((r) => r.date === date);

  const groupAcc = Object.fromEntries(
    ALL_GROUP_IDS.map((id) => [id, { revenue: 0, slKh: 0, slPayroll: 0 }]),
  ) as Record<GroupId, { revenue: number; slKh: number; slPayroll: number }>;

  const empMap = new Map<
    string,
    { code: string; name: string; revenue: number; slKh: number; orders: Set<string> }
  >();

  let revenue = 0;
  let slKh = 0;
  const orderIds = new Set<string>();

  for (const row of daySales) {
    const groupId = classifyRow(row, tranBaoConfig);
    if (!groupId) continue;
    const m = metricsForRow(row, groupId);
    groupAcc[groupId].revenue += m.revenue;
    groupAcc[groupId].slKh += m.slKh;
    groupAcc[groupId].slPayroll += m.slPayroll;
    revenue += m.revenue;
    slKh += m.slKh;
    if (row.orderId) orderIds.add(row.orderId);

    const code = row.employeeCode || `name:${row.employeeName}`;
    let emp = empMap.get(code);
    if (!emp) {
      emp = {
        code: row.employeeCode,
        name: row.employeeName || row.employeeCode || "—",
        revenue: 0,
        slKh: 0,
        orders: new Set(),
      };
      empMap.set(code, emp);
    }
    emp.revenue += m.revenue;
    emp.slKh += m.slKh;
    if (row.orderId) emp.orders.add(row.orderId);
  }

  const groups: DayGroupSlice[] =
    dailyRow != null
      ? ALL_GROUP_IDS.map((id) => ({
          groupId: id,
          label: GROUP_LABELS[id],
          revenue: dailyRow.byGroup[id].revenue,
          slKh: dailyRow.byGroup[id].slKh,
          slPayroll: dailyRow.byGroup[id].slPayroll,
        }))
      : ALL_GROUP_IDS.map((id) => ({
          groupId: id,
          label: GROUP_LABELS[id],
          ...groupAcc[id],
        }));

  return {
    date,
    revenue: dailyRow?.revenue ?? revenue,
    slKh: dailyRow?.slKh ?? slKh,
    invoices: dailyRow?.invoices ?? orderIds.size,
    visitors: dailyRow?.visitors ?? null,
    groups,
    employees: [...empMap.values()]
      .map((e) => ({
        code: e.code,
        name: e.name,
        revenue: e.revenue,
        slKh: e.slKh,
        invoices: e.orders.size,
      }))
      .sort((a, b) => b.revenue - a.revenue),
  };
}

export function buildGroupDetail2027(opts: {
  row: GroupSummaryRow;
  employees: EmployeeSummaryRow[];
  daily: DailyRow2027[];
  products: TopProductRow[];
  sales?: SalesRow2027[];
  tranBaoConfig?: TranBaoConfig;
  reportDate?: string;
}): GroupDetail2027 | null {
  const groupId = opts.row.groupId;
  if (groupId === "total" || groupId === "total-plus-tb") return null;

  const productsByEmp = new Map<string, Map<string, GroupEmployeeProductSlice>>();
  const sales = opts.sales ?? [];
  const config = opts.tranBaoConfig ?? { productCodes: [] };
  const asOf = opts.reportDate;

  for (const row of sales) {
    if (asOf && row.date > asOf) continue;
    const gid = classifyRow(row, config);
    if (gid !== groupId) continue;
    const empKey = row.employeeCode.trim() || `name:${row.employeeName.trim()}`;
    let byProduct = productsByEmp.get(empKey);
    if (!byProduct) {
      byProduct = new Map();
      productsByEmp.set(empKey, byProduct);
    }
    const productKey = row.productCode.trim() || row.productName.trim() || "—";
    const prev = byProduct.get(productKey);
    if (prev) {
      prev.quantity += row.quantity;
      prev.goldWeight += row.goldWeight;
      prev.revenue += row.netRevenue;
    } else {
      byProduct.set(productKey, {
        productCode: row.productCode.trim(),
        productName: row.productName.trim() || row.productCode.trim() || "—",
        quantity: row.quantity,
        goldWeight: row.goldWeight,
        revenue: row.netRevenue,
      });
    }
  }

  const employees: GroupEmployeeSlice[] = opts.employees
    .map((emp) => {
      const g = emp.groups[groupId];
      const empKey = emp.code.trim() || `name:${emp.name.trim()}`;
      const productMap = productsByEmp.get(empKey);
      const empProducts = productMap
        ? [...productMap.values()].sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity)
        : [];
      return {
        code: emp.code,
        name: emp.name,
        revenue: g.revenue,
        slKh: g.slKh,
        slPayroll: g.slPayroll,
        targetRevenue: g.targetRevenue,
        pctRevenue: g.pctRevenue,
        products: empProducts,
      };
    })
    .filter((e) => e.revenue > 0 || e.slKh > 0 || e.targetRevenue > 0 || e.products.length > 0)
    .sort((a, b) => b.revenue - a.revenue);

  const daily: GroupDaySlice[] = opts.daily.map((d) => ({
    date: d.date,
    revenue: d.byGroup[groupId].revenue,
    slKh: d.byGroup[groupId].slKh,
    slPayroll: d.byGroup[groupId].slPayroll,
  }));

  const products = opts.products
    .filter((p) => p.groupId === groupId)
    .slice(0, 20);

  return { row: opts.row, employees, daily, products };
}
