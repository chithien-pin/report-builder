"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { VisitorGroupCounts2027 } from "@/lib/report2027/types";
import {
  estimateVisitorHeadcount,
  sumVisitorGroups,
} from "@/lib/report2027/types";
import { formatNumber } from "@/lib/utils";

export function VisitorDayForm({
  reportDate,
  visitorCount,
  visitorGroups,
  onSaveVisitorDay,
}: {
  reportDate: string;
  visitorCount: number | null;
  visitorGroups: VisitorGroupCounts2027 | null;
  onSaveVisitorDay: (
    count: number | null,
    groups: VisitorGroupCounts2027 | null,
  ) => Promise<void>;
}) {
  const formId = useId();
  const [g1, setG1] = useState(visitorGroups ? String(visitorGroups.g1) : "");
  const [g2, setG2] = useState(visitorGroups ? String(visitorGroups.g2) : "");
  const [g3, setG3] = useState(visitorGroups ? String(visitorGroups.g3) : "");
  const [g4, setG4] = useState(visitorGroups ? String(visitorGroups.g4) : "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setG1(visitorGroups ? String(visitorGroups.g1) : "");
    setG2(visitorGroups ? String(visitorGroups.g2) : "");
    setG3(visitorGroups ? String(visitorGroups.g3) : "");
    setG4(visitorGroups ? String(visitorGroups.g4) : "");
  }, [reportDate, visitorGroups, visitorCount]);

  const draftGroups: VisitorGroupCounts2027 = {
    g1: parseCount(g1),
    g2: parseCount(g2),
    g3: parseCount(g3),
    g4: parseCount(g4),
  };
  const groupTotal = sumVisitorGroups(draftGroups) ?? 0;
  const headcount = estimateVisitorHeadcount(draftGroups) ?? 0;
  const hasAnyGroupInput = [g1, g2, g3, g4].some((v) => v.trim() !== "");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const groups = hasAnyGroupInput ? draftGroups : null;
      const count = groups ? estimateVisitorHeadcount(groups) : null;
      await onSaveVisitorDay(count, groups);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      aria-labelledby={`${formId}-title`}
      className="rounded-2xl border border-border/60 bg-lavender-soft/30 p-4"
      onSubmit={handleSubmit}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p
            id={`${formId}-title`}
            className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
          >
            Lượt khách ngày {reportDate.slice(8)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Tổng khách = ước SL người từ nhóm (1×+2×+3×+4×) · tổng nhóm cho CR nhóm
          </p>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lavender-soft text-primary">
          <Users className="h-4 w-4" />
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor={`${formId}-total`} className="text-xs">
            Tổng khách
          </Label>
          <Input
            id={`${formId}-total`}
            type="text"
            readOnly
            tabIndex={-1}
            value={hasAnyGroupInput ? formatNumber(headcount) : ""}
            placeholder="Tự tính từ nhóm"
            className="h-10 rounded-xl bg-muted/60 text-muted-foreground"
          />
          <p className="text-[11px] text-muted-foreground">CR cũ · tự động</p>
        </div>
        <Field id={`${formId}-g1`} label="Nhóm 1 khách" hint="Số nhóm" value={g1} onChange={setG1} />
        <Field id={`${formId}-g2`} label="Nhóm cặp" hint="2 khách" value={g2} onChange={setG2} />
        <Field id={`${formId}-g3`} label="Nhóm 3 khách" hint="Số nhóm" value={g3} onChange={setG3} />
        <Field id={`${formId}-g4`} label="Nhóm 4+ khách" hint="Số nhóm" value={g4} onChange={setG4} />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Tổng nhóm: <strong className="text-foreground">{formatNumber(groupTotal)}</strong>
          <span className="mx-1.5 text-border">·</span>
          Ước SL người: <strong className="text-foreground">{formatNumber(headcount)}</strong>
          <span className="text-muted-foreground/80"> (1× + 2× + 3× + 4×)</span>
        </p>
        <Button type="submit" size="sm" className="h-9" disabled={saving}>
          {saving ? "Đang lưu…" : "Lưu khách"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <Input
        id={id}
        name={id}
        type="number"
        min={0}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0"
        className="h-10 rounded-xl"
      />
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}

function parseCount(raw: string): number {
  const n = Number(raw.trim());
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}
