"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";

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
import type { ProductCatalogItem2027, TranBaoConfig } from "@/lib/report2027/types";
import { cn } from "@/lib/utils";

export function TranBaoConfigDialog({
  open,
  onOpenChange,
  config,
  catalog,
  suggestedCodes,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: TranBaoConfig;
  catalog: ProductCatalogItem2027[];
  suggestedCodes: string[];
  onSave: (config: TranBaoConfig) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {open ? (
          <TranBaoConfigForm
            key={JSON.stringify(config)}
            config={config}
            catalog={catalog}
            suggestedCodes={suggestedCodes}
            onOpenChange={onOpenChange}
            onSave={onSave}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function TranBaoConfigForm({
  config,
  catalog,
  suggestedCodes,
  onOpenChange,
  onSave,
}: {
  config: TranBaoConfig;
  catalog: ProductCatalogItem2027[];
  suggestedCodes: string[];
  onOpenChange: (open: boolean) => void;
  onSave: (config: TranBaoConfig) => Promise<void>;
}) {
  const [codes, setCodes] = useState<string[]>(config.productCodes);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const byCode = useMemo(() => {
    const map = new Map(catalog.map((item) => [item.code, item]));
    return map;
  }, [catalog]);

  const selectedItems = useMemo(
    () =>
      codes.map((code) => byCode.get(code) ?? { code, name: code }),
    [codes, byCode],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (item) =>
        item.code.toLowerCase().includes(q) || item.name.toLowerCase().includes(q),
    );
  }, [catalog, query]);

  function toggleCode(code: string) {
    setCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  }

  function removeCode(code: string) {
    setCodes((prev) => prev.filter((c) => c !== code));
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Cấu hình Trân Bảo</DialogTitle>
        <DialogDescription>
          Tự nhận diện BI: Dòng sản phẩm «24K Quà tặng» ∩ CHUNG_LOAI «Miếng vàng». Có thể
          bổ sung / bỏ mã tay bên dưới.
        </DialogDescription>
      </DialogHeader>

      <DialogBody className="space-y-4">
        {selectedItems.length > 0 ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Đã chọn ({selectedItems.length})</Label>
              <button
                type="button"
                className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground"
                onClick={() => setCodes([])}
              >
                Bỏ chọn hết
              </button>
            </div>
            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-border/60 bg-lavender-soft/30 p-2.5">
              {selectedItems.map((item) => (
                <span
                  key={item.code}
                  className={cn(
                    "inline-flex max-w-full items-center gap-1 rounded-full bg-lavender-soft px-2.5 py-1 text-xs font-medium text-primary",
                  )}
                  title={`${item.name} — ${item.code}`}
                >
                  <span className="truncate">{item.name || item.code}</span>
                  <button
                    type="button"
                    className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-primary/15"
                    aria-label={`Bỏ ${item.name || item.code}`}
                    onClick={() => removeCode(item.code)}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label>Tên hàng ({codes.length} đã chọn)</Label>
            <Input
              placeholder="Tìm mã / tên…"
              className="h-8 max-w-[220px] rounded-xl"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {catalog.length === 0 ? (
            <p className="rounded-xl bg-lavender-soft px-3 py-2 text-sm text-muted-foreground">
              Chưa có MA HANG trong dữ liệu. Hãy upload lại file Power BI.
            </p>
          ) : (
            <div className="max-h-72 overflow-auto rounded-xl border border-border/60">
              <ul className="divide-y divide-border/40">
                {filtered.map((item) => {
                  const checked = codes.includes(item.code);
                  return (
                    <li key={item.code}>
                      <label className="flex cursor-pointer items-start gap-3 px-3 py-2 hover:bg-lavender-soft/40">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleCode(item.code)}
                          className="mt-0.5"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium leading-snug">
                            {item.name || item.code}
                          </span>
                          <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">
                            {item.code}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
                {filtered.length === 0 ? (
                  <li className="px-3 py-4 text-center text-sm text-muted-foreground">
                    Không khớp «{query}»
                  </li>
                ) : null}
              </ul>
            </div>
          )}
        </div>
      </DialogBody>

      <DialogFooter className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={suggestedCodes.length === 0}
          onClick={() => setCodes([...suggestedCodes])}
        >
          Áp 24K Quà tặng ∩ Miếng vàng ({suggestedCodes.length})
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave({ productCodes: codes });
                onOpenChange(false);
              } finally {
                setSaving(false);
              }
            }}
          >
            {saving ? "Đang lưu…" : "Lưu"}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
