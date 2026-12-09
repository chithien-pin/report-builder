"use client";

import type { ComponentType } from "react";
import { Percent, Receipt, ShoppingBag, Users, Wallet } from "lucide-react";

import type { CrAuvUpt } from "@/lib/report2027/types";
import { cn, formatMillionTr, formatNumber, formatPctVi, formatVnd } from "@/lib/utils";

import { SectionHeader } from "./progress";

function MetricTile({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
  tone: "primary" | "coral" | "success" | "lavender";
}) {
  const toneCls = {
    primary: "bg-lavender-soft text-primary",
    coral: "bg-coral-soft text-coral",
    success: "bg-success/15 text-success",
    lavender: "bg-muted text-muted-foreground",
  }[tone];

  return (
    <div className="min-w-0 rounded-2xl border border-border/60 bg-card px-3.5 py-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full", toneCls)}>
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <p
        className="mt-2 truncate text-lg font-bold tabular-nums tracking-tight sm:text-xl"
        title={value}
      >
        {value}
      </p>
      <p className="mt-1 truncate text-xs text-muted-foreground" title={hint}>
        {hint}
      </p>
    </div>
  );
}

function MetricsBlock({
  title,
  data,
}: {
  title: string;
  data: CrAuvUpt;
}) {
  return (
    <div className="space-y-2.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
        <MetricTile
          label="Doanh thu"
          value={formatMillionTr(data.revenue)}
          hint={formatVnd(data.revenue)}
          icon={Wallet}
          tone="primary"
        />
        <MetricTile
          label="Hóa đơn"
          value={formatNumber(data.invoices)}
          hint="ID PT unique"
          icon={Receipt}
          tone="lavender"
        />
        <MetricTile
          label="CR"
          value={data.cr != null ? formatPctVi(data.cr) : "—"}
          hint={
            data.visitors != null
              ? `${data.invoices} HĐ / ${data.visitors} khách`
              : "Nhập khách ở chi tiết ngày"
          }
          icon={Percent}
          tone="success"
        />
        <MetricTile
          label="CR nhóm (Cũ)"
          value={data.crGroup != null ? formatPctVi(data.crGroup) : "—"}
          hint={
            data.groupVisitors != null
              ? `${data.invoices} HĐ / ${data.groupVisitors} nhóm`
              : "Nhập nhóm ở chi tiết ngày"
          }
          icon={Users}
          tone="coral"
        />
        <MetricTile
          label="AUV"
          value={data.auv != null ? formatMillionTr(data.auv) : "—"}
          hint="Doanh thu / HĐ"
          icon={Wallet}
          tone="coral"
        />
        <MetricTile
          label="UPT"
          value={data.upt != null ? formatNumber(data.upt) : "—"}
          hint={`${formatNumber(data.items)} món`}
          icon={ShoppingBag}
          tone="primary"
        />
      </div>
    </div>
  );
}

export function CrCard({
  reportDate,
  day,
  mtd,
}: {
  reportDate: string;
  day: CrAuvUpt;
  mtd: CrAuvUpt;
}) {
  return (
    <div className="soft-card mb-5 overflow-hidden">
      <SectionHeader
        title="Chỉ số vận hành"
        badge={`Lũy kế đến ${reportDate.slice(8)}/${reportDate.slice(5, 7)}`}
        description="CR / CR nhóm lấy từ lượt khách nhập trong popup chi tiết từng ngày"
      />

      <div className="space-y-5 p-4">
        <MetricsBlock title={`Trong ngày ${reportDate.slice(8)}`} data={day} />
        <MetricsBlock title="Lũy kế tháng" data={mtd} />
      </div>
    </div>
  );
}
