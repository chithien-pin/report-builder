"use client";

import { useState, type ComponentType } from "react";
import { Percent, Receipt, ShoppingBag, Users, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    <div className="rounded-2xl border border-border/60 bg-card px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-full", toneCls)}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-xl font-bold tabular-nums tracking-tight md:text-2xl">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function CrCard({
  reportDate,
  day,
  mtd,
  visitorCount,
  onSaveVisitor,
}: {
  reportDate: string;
  day: CrAuvUpt;
  mtd: CrAuvUpt;
  visitorCount: number | null;
  onSaveVisitor: (count: number | null) => Promise<void>;
}) {
  return (
    <div className="soft-card mb-5 overflow-hidden">
      <SectionHeader
        title="Chỉ số vận hành"
        badge={`Ngày ${reportDate.slice(8)}`}
        description="CR = số HĐ / lượt khách · AUV = DT / HĐ · UPT = SL món / HĐ"
      />

      <div className="grid gap-3 p-4 lg:grid-cols-[240px_1fr]">
        <VisitorEditor
          key={`${reportDate}:${visitorCount ?? ""}`}
          reportDate={reportDate}
          visitorCount={visitorCount}
          onSaveVisitor={onSaveVisitor}
        />

        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Trong ngày
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <MetricTile
              label="Doanh thu"
              value={formatVnd(day.revenue)}
              hint={formatMillionTr(day.revenue)}
              icon={Wallet}
              tone="primary"
            />
            <MetricTile
              label="Hóa đơn"
              value={formatNumber(day.invoices)}
              hint="ID PT unique"
              icon={Receipt}
              tone="lavender"
            />
            <MetricTile
              label="CR"
              value={day.cr != null ? formatPctVi(day.cr) : "—"}
              hint={
                day.visitors != null ? `${day.invoices} HĐ / ${day.visitors} khách` : "Chưa nhập khách"
              }
              icon={Percent}
              tone="success"
            />
            <MetricTile
              label="AUV"
              value={day.auv != null ? formatMillionTr(day.auv) : "—"}
              hint="Doanh thu / HĐ"
              icon={Wallet}
              tone="coral"
            />
            <MetricTile
              label="UPT"
              value={day.upt != null ? formatNumber(day.upt) : "—"}
              hint={`${formatNumber(day.items)} món`}
              icon={ShoppingBag}
              tone="primary"
            />
          </div>

          <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Lũy kế tháng
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <MetricTile
              label="Doanh thu"
              value={formatVnd(mtd.revenue)}
              hint={formatMillionTr(mtd.revenue)}
              icon={Wallet}
              tone="primary"
            />
            <MetricTile
              label="Hóa đơn"
              value={formatNumber(mtd.invoices)}
              hint="ID PT unique"
              icon={Receipt}
              tone="lavender"
            />
            <MetricTile
              label="CR"
              value={mtd.cr != null ? formatPctVi(mtd.cr) : "—"}
              hint={
                mtd.visitors != null ? `${mtd.invoices} HĐ / ${mtd.visitors} khách` : "Chưa nhập khách"
              }
              icon={Percent}
              tone="success"
            />
            <MetricTile
              label="AUV"
              value={mtd.auv != null ? formatMillionTr(mtd.auv) : "—"}
              hint="Doanh thu / HĐ"
              icon={Wallet}
              tone="coral"
            />
            <MetricTile
              label="UPT"
              value={mtd.upt != null ? formatNumber(mtd.upt) : "—"}
              hint={`${formatNumber(mtd.items)} món`}
              icon={ShoppingBag}
              tone="primary"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function VisitorEditor({
  reportDate,
  visitorCount,
  onSaveVisitor,
}: {
  reportDate: string;
  visitorCount: number | null;
  onSaveVisitor: (count: number | null) => Promise<void>;
}) {
  const [value, setValue] = useState(visitorCount != null ? String(visitorCount) : "");
  const [saving, setSaving] = useState(false);

  return (
    <div className="rounded-2xl border border-border/60 bg-lavender-soft/40 px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Lượt khách ngày {reportDate.slice(8)}
        </p>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lavender-soft text-primary">
          <Users className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 flex gap-2">
        <Input
          type="number"
          min={0}
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Nhập số"
          className="h-10 rounded-xl"
        />
        <Button
          size="sm"
          className="h-10"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            try {
              const raw = value.trim();
              await onSaveVisitor(raw === "" ? null : Number(raw));
            } finally {
              setSaving(false);
            }
          }}
        >
          Lưu
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Dùng để tính CR ngày / lũy kế</p>
    </div>
  );
}
