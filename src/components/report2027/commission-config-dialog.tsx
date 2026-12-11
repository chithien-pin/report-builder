"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  asStoreLevel2027,
  cloneCommissionRates2027,
  createDefaultCommissionConfig2027,
  ratesChtForStoreLevel2027,
  ratesTvvForStoreLevel2027,
  STORE_LEVELS_2027,
  type CommissionConfig2027,
  type CommissionRates2027,
  type StoreLevel2027,
} from "@/lib/report2027/commission-defaults";
import type { TranBaoMonthMode2027 } from "@/lib/report2027/commission-tran-bao";

function parseNum(raw: string): number {
  const n = Number(String(raw).replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

const TVV_FIELDS: {
  key: keyof CommissionRates2027;
  label: string;
  hint: string;
  step?: string;
}[] = [
  { key: "vangTtPerChi", label: "Vàng tích trữ", hint: "đ / chỉ" },
  { key: "vangTaPerChi", label: "TS vàng ta (chỉ)", hint: "đ / chỉ · = VTT" },
  {
    key: "vangTaLaborPct",
    label: "TS vàng ta — tiền công",
    hint: "% TIEN CONG BAN",
    step: "0.01",
  },
  { key: "yBstPct", label: "TS Ý + BST", hint: "% DT", step: "0.01" },
  { key: "vangTayPct", label: "TS vàng Tây khác", hint: "% DT", step: "0.01" },
  { key: "honHopPct", label: "Hỗn hợp", hint: "% DT", step: "0.01" },
  {
    key: "bacTtPerChi",
    label: "Bạc tích trữ",
    hint: "đ / chỉ · Excel NVBH",
    step: "0.001",
  },
];

const CHT_FIELDS: {
  key: keyof CommissionRates2027;
  label: string;
  hint: string;
  step?: string;
}[] = [
  { key: "vangTtPerChi", label: "Vàng tích trữ", hint: "đ / chỉ · giữ mức cũ" },
  { key: "vangTaPerChi", label: "TS vàng ta (chỉ)", hint: "đ / chỉ" },
  {
    key: "vangTaLaborPct",
    label: "TS vàng ta — tiền công",
    hint: "% TIEN CONG BAN",
    step: "0.01",
  },
  { key: "yBstPct", label: "TS Ý + BST", hint: "% DT", step: "0.01" },
  { key: "vangTayPct", label: "TS vàng Tây khác", hint: "% DT", step: "0.01" },
  { key: "honHopPct", label: "Hỗn hợp", hint: "% DT", step: "0.01" },
  {
    key: "bacTtPerChi",
    label: "Bạc tích trữ",
    hint: "đ / chỉ · = VTT CHT",
    step: "0.001",
  },
];

function RateGrid({
  rates,
  fields,
  idPrefix,
  onChange,
}: {
  rates: CommissionRates2027;
  fields: typeof TVV_FIELDS;
  idPrefix: string;
  onChange: (key: keyof CommissionRates2027, raw: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map((field) => (
        <div key={field.key} className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-${field.key}`}>{field.label}</Label>
          <Input
            id={`${idPrefix}-${field.key}`}
            type="number"
            step={field.step ?? "1"}
            className="h-9 rounded-lg text-right"
            value={rates[field.key]}
            onChange={(e) => onChange(field.key, e.target.value)}
          />
          <p className="text-[11px] text-muted-foreground">{field.hint}</p>
        </div>
      ))}
    </div>
  );
}

export function CommissionConfigDialog2027({
  open,
  onOpenChange,
  value,
  employeeNames,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: CommissionConfig2027;
  employeeNames?: string[];
  onSave: (config: CommissionConfig2027) => void;
}) {
  const [draft, setDraft] = useState<CommissionConfig2027>(value);

  useEffect(() => {
    if (open) {
      setDraft({
        storeLevel: value.storeLevel ?? 5,
        chtName: value.chtName ?? "",
        chtDeputy: value.chtDeputy ?? false,
        tranBaoMonthMode: value.tranBaoMonthMode ?? "tiered",
        rates: cloneCommissionRates2027(value.rates),
        ratesCht: cloneCommissionRates2027(
          value.ratesCht ?? ratesChtForStoreLevel2027(value.storeLevel ?? 5),
        ),
      });
    }
  }, [open, value]);

  function setStoreLevel(level: StoreLevel2027) {
    setDraft((prev) => ({
      ...prev,
      storeLevel: level,
      rates: {
        ...ratesTvvForStoreLevel2027(level),
        bacTtPerChi: prev.rates.bacTtPerChi,
        tranBaoPerChi: prev.rates.tranBaoPerChi,
      },
      ratesCht: {
        ...ratesChtForStoreLevel2027(level),
        bacTtPerChi: prev.ratesCht.bacTtPerChi,
      },
    }));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Cấu hình hoa hồng</DialogTitle>
          <DialogDescription>
            Tờ trình KBL T8/2026 · TVV + CHT theo cấp shop. Trân Bảo theo Excel (đ/miếng ×
            bậc). CHP = 80% đơn giá CHT.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="hh-store-level">Cấp cửa hàng</Label>
              <select
                id="hh-store-level"
                className="flex h-10 w-full cursor-pointer rounded-full border-0 bg-muted px-4 text-sm"
                value={draft.storeLevel}
                onChange={(e) => setStoreLevel(asStoreLevel2027(e.target.value))}
              >
                {STORE_LEVELS_2027.map((lv) => (
                  <option key={lv} value={lv}>
                    Cấp {lv}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hh-cht-name">Cửa hàng trưởng / phó</Label>
              <Input
                id="hh-cht-name"
                list="hh-cht-name-options"
                placeholder="Tên CHT / CHP"
                value={draft.chtName}
                onChange={(e) => setDraft((p) => ({ ...p, chtName: e.target.value }))}
              />
              <datalist id="hh-cht-name-options">
                {(employeeNames ?? []).map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Checkbox
                id="hh-cht-deputy"
                checked={draft.chtDeputy}
                onCheckedChange={(checked) =>
                  setDraft((p) => ({ ...p, chtDeputy: checked === true }))
                }
              />
              <Label htmlFor="hh-cht-deputy" className="cursor-pointer font-normal">
                Cửa hàng phó (hưởng 80% đơn giá CHT)
              </Label>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="hh-tb-mode">Trân Bảo — tháng áp dụng HH</Label>
              <select
                id="hh-tb-mode"
                className="flex h-10 w-full cursor-pointer rounded-full border-0 bg-muted px-4 text-sm"
                value={draft.tranBaoMonthMode ?? "tiered"}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    tranBaoMonthMode: e.target.value as TranBaoMonthMode2027,
                  }))
                }
              >
                <option value="tiered">Tháng theo bậc (T2+) — đơn giá × bậc SL 1–4</option>
                <option value="first">Tháng đầu — đơn giá tháng đầu × tỷ lệ cố định</option>
              </select>
              <p className="text-[11px] text-muted-foreground">
                Rule BI: 24K Quà tặng ∩ Miếng vàng. Đơn giá theo bản vị miếng; bậc theo thứ tự
                bán tích lũy từng TVV.
              </p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Đơn giá tư vấn viên</p>
            <RateGrid
              rates={draft.rates}
              fields={TVV_FIELDS}
              idPrefix="tvv"
              onChange={(key, raw) =>
                setDraft((p) => ({
                  ...p,
                  rates: { ...p.rates, [key]: parseNum(raw) },
                }))
              }
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Đơn giá cửa hàng trưởng</p>
            <p className="mb-2 text-[11px] text-muted-foreground">
              Tính trên tổng sản lượng / DT / tiền công cả cửa hàng.
            </p>
            <RateGrid
              rates={draft.ratesCht}
              fields={CHT_FIELDS}
              idPrefix="cht"
              onChange={(key, raw) =>
                setDraft((p) => ({
                  ...p,
                  ratesCht: { ...p.ratesCht, [key]: parseNum(raw) },
                }))
              }
            />
          </div>
        </DialogBody>

        <DialogFooter className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              setDraft({
                ...createDefaultCommissionConfig2027(),
                chtName: draft.chtName,
                chtDeputy: draft.chtDeputy,
              })
            }
          >
            <RotateCcw className="h-4 w-4" />
            Mặc định cấp 5
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button
              type="button"
              onClick={() => {
                onSave(draft);
                onOpenChange(false);
              }}
            >
              Lưu
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
