"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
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
  ratesForStoreLevel2027,
  STORE_LEVELS_2027,
  type CommissionConfig2027,
  type CommissionRates2027,
  type StoreLevel2027,
} from "@/lib/report2027/commission-defaults";

function parseNum(raw: string): number {
  const n = Number(String(raw).replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

const RATE_FIELDS: {
  key: keyof CommissionRates2027;
  label: string;
  hint: string;
  step?: string;
}[] = [
  {
    key: "vangTtPerChi",
    label: "Vàng tích trữ",
    hint: "đ / chỉ · tờ trình (= đơn giá vàng ta)",
  },
  {
    key: "vangTaPerChi",
    label: "TS vàng ta (chỉ)",
    hint: "đ / chỉ · = VTT cùng cấp",
  },
  {
    key: "vangTaLaborPct",
    label: "TS vàng ta — tiền công",
    hint: "% TIEN CONG BAN",
    step: "0.01",
  },
  {
    key: "yBstPct",
    label: "TS Ý + BST",
    hint: "% doanh thu",
    step: "0.01",
  },
  {
    key: "vangTayPct",
    label: "TS vàng Tây khác",
    hint: "% doanh thu",
    step: "0.01",
  },
  {
    key: "honHopPct",
    label: "Hỗn hợp",
    hint: "% doanh thu",
    step: "0.01",
  },
  {
    key: "bacTtPerChi",
    label: "Bạc tích trữ",
    hint: "đ / chỉ · Excel NVBH (ngoài bảng cấp)",
    step: "0.001",
  },
  {
    key: "tranBaoPerChi",
    label: "Trân Bảo / KGBG",
    hint: "đ / chỉ · Excel NVBH (ngoài tờ trình)",
  },
];

export function CommissionConfigDialog2027({
  open,
  onOpenChange,
  value,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: CommissionConfig2027;
  onSave: (config: CommissionConfig2027) => void;
}) {
  const [draft, setDraft] = useState<CommissionConfig2027>(value);

  useEffect(() => {
    if (open) {
      setDraft({
        storeLevel: value.storeLevel ?? 5,
        rates: cloneCommissionRates2027(value.rates),
      });
    }
  }, [open, value]);

  function setStoreLevel(level: StoreLevel2027) {
    setDraft((prev) => ({
      storeLevel: level,
      rates: {
        ...ratesForStoreLevel2027(level),
        bacTtPerChi: prev.rates.bacTtPerChi,
        tranBaoPerChi: prev.rates.tranBaoPerChi,
      },
    }));
  }

  function setRate(key: keyof CommissionRates2027, raw: string) {
    setDraft((prev) => ({
      ...prev,
      rates: { ...prev.rates, [key]: parseNum(raw) },
    }));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Cấu hình hoa hồng TVV</DialogTitle>
          <DialogDescription>
            Tờ trình KBL T8/2026 · đơn giá theo cấp shop. Chưa áp chặn sàn 70% / bậc vượt
            KPI.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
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
            <p className="text-[11px] text-muted-foreground">
              Đổi cấp sẽ nạp lại đơn giá TVV theo tờ trình (giữ Bạc / Trân Bảo đang nhập).
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {RATE_FIELDS.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={`hh-${field.key}`}>{field.label}</Label>
                <Input
                  id={`hh-${field.key}`}
                  type="number"
                  step={field.step ?? "1"}
                  className="h-9 rounded-lg text-right"
                  value={draft.rates[field.key]}
                  onChange={(e) => setRate(field.key, e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">{field.hint}</p>
              </div>
            ))}
          </div>
        </DialogBody>

        <DialogFooter className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDraft(createDefaultCommissionConfig2027())}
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
