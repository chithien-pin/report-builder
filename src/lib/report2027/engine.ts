import { classifyRow, metricsForRow } from "./classify";
import { daysInMonth, monthKeyFromDate } from "./parse-helpers";
import {
  ALL_GROUP_IDS,
  CORE_GROUP_IDS,
  GROUP_LABELS,
  emptyGroupMetrics,
  emptyMetrics,
  type CrAuvUpt,
  type DailyRow2027,
  type EmployeeGroupActual,
  type EmployeeSummaryRow,
  type GroupId,
  type GroupMetrics,
  type GroupSummaryRow,
  type MetricProgress,
  type MetricTriple,
  type ReportSnapshot2027,
  type SalesRow2027,
  type TargetData2027,
  type TopProductRow,
  type TranBaoConfig,
  type VisitorGroupCounts2027,
  sumVisitorGroups,
} from "./types";

interface ClassifiedRow {
  row: SalesRow2027;
  groupId: GroupId;
  revenue: number;
  slKh: number;
  slPayroll: number;
  laborFee: number;
}

function safePct(actual: number, target: number): number | null {
  if (!target) return null;
  return actual / target;
}

function addTriple(a: MetricTriple, b: MetricTriple): MetricTriple {
  return {
    revenue: a.revenue + b.revenue,
    slKh: a.slKh + b.slKh,
    slPayroll: a.slPayroll + b.slPayroll,
    laborFee: a.laborFee + b.laborFee,
  };
}

function sumGroups(groups: GroupMetrics, ids: GroupId[]): MetricTriple {
  return ids.reduce((acc, id) => addTriple(acc, groups[id]), emptyMetrics());
}

function classifyAll(rows: SalesRow2027[], config: TranBaoConfig): ClassifiedRow[] {
  const out: ClassifiedRow[] = [];
  for (const row of rows) {
    const groupId = classifyRow(row, config);
    if (!groupId) continue;
    const m = metricsForRow(row, groupId);
    out.push({ row, groupId, ...m });
  }
  return out;
}

function accumulate(
  items: ClassifiedRow[],
  predicate: (c: ClassifiedRow) => boolean,
): GroupMetrics {
  const metrics = emptyGroupMetrics();
  for (const c of items) {
    if (!predicate(c)) continue;
    metrics[c.groupId] = addTriple(metrics[c.groupId], {
      revenue: c.revenue,
      slKh: c.slKh,
      slPayroll: c.slPayroll,
      laborFee: c.laborFee,
    });
  }
  return metrics;
}

function buildProgress(
  actualDay: number,
  actualMtd: number,
  actualBefore: number,
  targetMonth: number,
  daysRemaining: number,
  dayOfMonth: number,
  daysInMo: number,
): MetricProgress {
  const targetDay = daysRemaining > 0 ? (targetMonth - actualBefore) / daysRemaining : 0;
  const projectedDenom = targetMonth * (dayOfMonth / daysInMo);
  return {
    actualDay,
    targetDay,
    pctDay: safePct(actualDay, targetDay),
    actualMtd,
    targetMonth,
    pctMonth: safePct(actualMtd, targetMonth),
    remaining: targetMonth - actualMtd,
    projectedPct: projectedDenom > 0 ? actualMtd / projectedDenom : null,
  };
}

function buildSummaryRows(
  dayMetrics: GroupMetrics,
  mtdMetrics: GroupMetrics,
  beforeMetrics: GroupMetrics,
  storePlan: GroupMetrics,
  daysRemaining: number,
  dayOfMonth: number,
  daysInMo: number,
): GroupSummaryRow[] {
  const rows: GroupSummaryRow[] = [];

  for (const id of ALL_GROUP_IDS) {
    const rev = buildProgress(
      dayMetrics[id].revenue,
      mtdMetrics[id].revenue,
      beforeMetrics[id].revenue,
      storePlan[id].revenue,
      daysRemaining,
      dayOfMonth,
      daysInMo,
    );
    rows.push({
      groupId: id,
      label: GROUP_LABELS[id],
      revenue: rev,
      slKh: buildProgress(
        dayMetrics[id].slKh,
        mtdMetrics[id].slKh,
        beforeMetrics[id].slKh,
        storePlan[id].slKh,
        daysRemaining,
        dayOfMonth,
        daysInMo,
      ),
      slPayroll: buildProgress(
        dayMetrics[id].slPayroll,
        mtdMetrics[id].slPayroll,
        beforeMetrics[id].slPayroll,
        storePlan[id].slPayroll,
        daysRemaining,
        dayOfMonth,
        daysInMo,
      ),
      share: null,
    });
  }

  const coreDay = sumGroups(dayMetrics, CORE_GROUP_IDS);
  const coreMtd = sumGroups(mtdMetrics, CORE_GROUP_IDS);
  const coreBefore = sumGroups(beforeMetrics, CORE_GROUP_IDS);
  const corePlan = sumGroups(storePlan, CORE_GROUP_IDS);
  const allIds = ALL_GROUP_IDS;
  const plusDay = sumGroups(dayMetrics, allIds);
  const plusMtd = sumGroups(mtdMetrics, allIds);
  const plusBefore = sumGroups(beforeMetrics, allIds);
  const plusPlan = sumGroups(storePlan, allIds);

  const totalRow: GroupSummaryRow = {
    groupId: "total",
    label: "TỔNG (6 nhóm)",
    revenue: buildProgress(
      coreDay.revenue,
      coreMtd.revenue,
      coreBefore.revenue,
      corePlan.revenue,
      daysRemaining,
      dayOfMonth,
      daysInMo,
    ),
    slKh: buildProgress(
      coreDay.slKh,
      coreMtd.slKh,
      coreBefore.slKh,
      corePlan.slKh,
      daysRemaining,
      dayOfMonth,
      daysInMo,
    ),
    slPayroll: buildProgress(
      coreDay.slPayroll,
      coreMtd.slPayroll,
      coreBefore.slPayroll,
      corePlan.slPayroll,
      daysRemaining,
      dayOfMonth,
      daysInMo,
    ),
    share: 1,
  };

  const plusRow: GroupSummaryRow = {
    groupId: "total-plus-tb",
    label: "Tổng + Trân Bảo",
    revenue: buildProgress(
      plusDay.revenue,
      plusMtd.revenue,
      plusBefore.revenue,
      plusPlan.revenue,
      daysRemaining,
      dayOfMonth,
      daysInMo,
    ),
    slKh: buildProgress(
      plusDay.slKh,
      plusMtd.slKh,
      plusBefore.slKh,
      plusPlan.slKh,
      daysRemaining,
      dayOfMonth,
      daysInMo,
    ),
    slPayroll: buildProgress(
      plusDay.slPayroll,
      plusMtd.slPayroll,
      plusBefore.slPayroll,
      plusPlan.slPayroll,
      daysRemaining,
      dayOfMonth,
      daysInMo,
    ),
    share: null,
  };

  const denom = coreMtd.revenue;
  for (const row of rows) {
    if (row.groupId === "tran-bao") {
      row.share = null;
      continue;
    }
    row.share = denom > 0 ? row.revenue.actualMtd / denom : null;
  }

  return [totalRow, ...rows.filter((r) => r.groupId !== "tran-bao"), rows.find((r) => r.groupId === "tran-bao")!, plusRow];
}

function buildCr(
  items: ClassifiedRow[],
  visitors: number | null,
  groupVisitors: number | null = null,
): CrAuvUpt {
  const orderIds = new Set<string>();
  let itemsCount = 0;
  let revenue = 0;
  for (const c of items) {
    if (c.row.orderId) orderIds.add(c.row.orderId);
    itemsCount += c.row.quantity;
    revenue += c.revenue;
  }
  const invoices = orderIds.size;
  return {
    invoices,
    visitors,
    groupVisitors,
    items: itemsCount,
    revenue,
    cr: visitors != null && visitors > 0 ? invoices / visitors : null,
    crGroup: groupVisitors != null && groupVisitors > 0 ? invoices / groupVisitors : null,
    auv: invoices > 0 ? revenue / invoices : null,
    upt: invoices > 0 ? itemsCount / invoices : null,
  };
}

function buildEmployees(
  mtdItems: ClassifiedRow[],
  target: TargetData2027,
  dayOfMonth: number,
  daysInMo: number,
): EmployeeSummaryRow[] {
  const byCode = new Map<
    string,
    { name: string; metrics: GroupMetrics }
  >();

  for (const emp of target.employees) {
    byCode.set(emp.code, { name: emp.name, metrics: emptyGroupMetrics() });
  }

  for (const c of mtdItems) {
    const code = c.row.employeeCode || `name:${c.row.employeeName}`;
    let entry = byCode.get(code);
    if (!entry) {
      entry = { name: c.row.employeeName, metrics: emptyGroupMetrics() };
      byCode.set(code, entry);
    } else if (!entry.name) {
      entry.name = c.row.employeeName;
    }
    entry.metrics[c.groupId] = addTriple(entry.metrics[c.groupId], {
      revenue: c.revenue,
      slKh: c.slKh,
      slPayroll: c.slPayroll,
      laborFee: c.laborFee,
    });
  }

  const planByCode = new Map(target.employees.map((e) => [e.code, e]));
  const rows: EmployeeSummaryRow[] = [];

  for (const [code, entry] of byCode) {
    const plan = planByCode.get(code);
    const groups = {} as Record<GroupId, EmployeeGroupActual>;
    let totalRevenue = 0;
    let totalTargetRevenue = 0;

    for (const id of ALL_GROUP_IDS) {
      const actual = entry.metrics[id];
      const targetM = plan?.groups[id] ?? emptyMetrics();
      const projectedDenom = targetM.revenue * (dayOfMonth / daysInMo);
      groups[id] = {
        revenue: actual.revenue,
        slKh: actual.slKh,
        slPayroll: actual.slPayroll,
        laborFee: actual.laborFee,
        targetRevenue: targetM.revenue,
        targetSlKh: targetM.slKh,
        targetSlPayroll: targetM.slPayroll,
        pctRevenue: safePct(actual.revenue, targetM.revenue),
        pctSlKh: safePct(actual.slKh, targetM.slKh),
        pctSlPayroll: safePct(actual.slPayroll, targetM.slPayroll),
        remainingRevenue: targetM.revenue - actual.revenue,
        projectedPctRevenue: projectedDenom > 0 ? actual.revenue / projectedDenom : null,
      };
      totalRevenue += actual.revenue;
      totalTargetRevenue += targetM.revenue;
    }

    const projectedDenom = totalTargetRevenue * (dayOfMonth / daysInMo);
    rows.push({
      code: code.startsWith("name:") ? "" : code,
      name: entry.name || plan?.name || code,
      groups,
      totalRevenue,
      totalTargetRevenue,
      pctRevenue: safePct(totalRevenue, totalTargetRevenue),
      remainingRevenue: totalTargetRevenue - totalRevenue,
      projectedPctRevenue: projectedDenom > 0 ? totalRevenue / projectedDenom : null,
    });
  }

  rows.sort((a, b) => b.totalRevenue - a.totalRevenue);
  return rows;
}

function buildTopProducts(mtdItems: ClassifiedRow[], limit = 30): TopProductRow[] {
  const map = new Map<string, TopProductRow>();
  for (const c of mtdItems) {
    const key = `${c.groupId}::${c.row.productCode || c.row.productName}`;
    const prev = map.get(key);
    if (prev) {
      prev.quantity += c.row.quantity;
      prev.revenue += c.revenue;
    } else {
      map.set(key, {
        productCode: c.row.productCode,
        productName: c.row.productName,
        groupId: c.groupId,
        quantity: c.row.quantity,
        revenue: c.revenue,
      });
    }
  }
  return [...map.values()]
    .sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity)
    .slice(0, limit);
}

function buildDaily(
  classified: ClassifiedRow[],
  monthDates: string[],
  visitorsByDate: Record<string, number>,
): DailyRow2027[] {
  return monthDates.map((date) => {
    const dayItems = classified.filter((c) => c.row.date === date);
    const byGroup = accumulate(dayItems, () => true);
    const orderIds = new Set<string>();
    let revenue = 0;
    let slKh = 0;
    for (const c of dayItems) {
      if (c.row.orderId) orderIds.add(c.row.orderId);
      revenue += c.revenue;
      slKh += c.slKh;
    }
    return {
      date,
      revenue,
      slKh,
      invoices: orderIds.size,
      visitors: visitorsByDate[date] ?? null,
      byGroup,
    };
  });
}

function allDatesInMonth(planMonth: string): string[] {
  const [y, m] = planMonth.split("-").map(Number);
  const n = daysInMonth(y, m);
  const out: string[] = [];
  for (let d = 1; d <= n; d++) {
    out.push(`${planMonth}-${String(d).padStart(2, "0")}`);
  }
  return out;
}

export function buildReportSnapshot2027(opts: {
  sales: SalesRow2027[];
  target: TargetData2027;
  tranBaoConfig: TranBaoConfig;
  reportDate: string;
  visitorsByDate: Record<string, number>;
  visitorGroupsByDate?: Record<string, VisitorGroupCounts2027>;
  storeCode?: string | null;
  productCatalog?: { code: string; name: string }[];
}): ReportSnapshot2027 {
  const {
    sales,
    target,
    tranBaoConfig,
    reportDate,
    visitorsByDate,
    visitorGroupsByDate = {},
  } = opts;
  const planMonth =
    target.planMonth ?? monthKeyFromDate(reportDate) ?? reportDate.slice(0, 7);
  const [year, month] = planMonth.split("-").map(Number);
  const daysInMo = daysInMonth(year, month);
  const dayOfMonth = Number(reportDate.slice(8, 10));
  const daysRemaining = Math.max(1, daysInMo - dayOfMonth + 1);

  const classified = classifyAll(sales, tranBaoConfig).filter((c) =>
    c.row.date.startsWith(planMonth),
  );

  const dayItems = classified.filter((c) => c.row.date === reportDate);
  const mtdItems = classified.filter((c) => c.row.date <= reportDate);
  const beforeItems = classified.filter((c) => c.row.date < reportDate);

  const dayMetrics = accumulate(dayItems, () => true);
  const mtdMetrics = accumulate(mtdItems, () => true);
  const beforeMetrics = accumulate(beforeItems, () => true);

  const summary = buildSummaryRows(
    dayMetrics,
    mtdMetrics,
    beforeMetrics,
    target.store.groups,
    daysRemaining,
    dayOfMonth,
    daysInMo,
  );

  // Show all days of month up to last sales date or report date
  const lastSales = sales
    .filter((s) => s.date.startsWith(planMonth))
    .map((s) => s.date)
    .sort()
    .at(-1);
  const endDate = [reportDate, lastSales].filter(Boolean).sort().at(-1)!;
  const dailyDates = allDatesInMonth(planMonth).filter((d) => d <= endDate);

  const dayVisitors = visitorsByDate[reportDate] ?? null;
  const dayGroupVisitors = sumVisitorGroups(visitorGroupsByDate[reportDate]);

  let mtdVisitors: number | null = null;
  let hasAnyVisitor = false;
  let visitorSum = 0;
  let mtdGroupVisitors: number | null = null;
  let hasAnyGroup = false;
  let groupSum = 0;
  for (const d of dailyDates) {
    if (d > reportDate) continue;
    if (visitorsByDate[d] != null) {
      hasAnyVisitor = true;
      visitorSum += visitorsByDate[d];
    }
    const dayGroups = sumVisitorGroups(visitorGroupsByDate[d]);
    if (dayGroups != null) {
      hasAnyGroup = true;
      groupSum += dayGroups;
    }
  }
  if (hasAnyVisitor) mtdVisitors = visitorSum;
  if (hasAnyGroup) mtdGroupVisitors = groupSum;

  return {
    reportDate,
    planMonth,
    daysInMonth: daysInMo,
    dayOfMonth,
    daysRemaining,
    storeCode: opts.storeCode ?? null,
    summary,
    employees: buildEmployees(mtdItems, target, dayOfMonth, daysInMo),
    crDay: buildCr(dayItems, dayVisitors, dayGroupVisitors),
    crMtd: buildCr(mtdItems, mtdVisitors, mtdGroupVisitors),
    topProducts: buildTopProducts(mtdItems),
    daily: buildDaily(classified, dailyDates, visitorsByDate),
    productCatalog: opts.productCatalog ?? [],
  };
}
