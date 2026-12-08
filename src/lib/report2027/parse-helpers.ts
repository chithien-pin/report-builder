export function excelSerialToIso(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 30000 || serial >= 100000) return null;
  const d = new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
  const y = d.getUTCFullYear();
  if (y < 1900 || y > 2100) return null;
  return `${y}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function parseVnNumber(raw: string): number {
  const s = raw.trim().replace(/\s/g, "");
  if (!s || s === "-" || s === "0") return 0;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    return Number(s.replace(/\./g, "").replace(",", ".")) || 0;
  }
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
    return Number(s.replace(/,/g, "")) || 0;
  }
  if (/^\d+,\d+$/.test(s)) return Number(s.replace(",", ".")) || 0;
  if (/^\d+\.\d+$/.test(s) && s.split(".")[1].length <= 2) return Number(s) || 0;
  return (
    Number(
      s.replace(/,/g, "").replace(/\./g, (m, _offset, str) => {
        const dots = (String(str).match(/\./g) || []).length;
        return dots > 1 ? "" : m;
      }),
    ) || 0
  );
}

export function toNumber(value: unknown): number {
  if (value == null || value === "") return 0;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const excelEpoch = Date.UTC(1899, 11, 30);
    let serial = (value.getTime() - excelEpoch) / 86400000;
    if (serial >= 60) serial += 1;
    return Number.isFinite(serial) ? serial : 0;
  }
  return parseVnNumber(String(value));
}

export function normKey(value: string): string {
  return value.trim().normalize("NFC").toLowerCase();
}

export function pick(row: Record<string, unknown>, ...names: string[]): unknown {
  const keys = Object.keys(row);
  const normalized = new Map(keys.map((k) => [normKey(k), k]));
  for (const name of names) {
    const hit = normalized.get(normKey(name));
    if (hit != null) return row[hit];
  }
  for (const name of names) {
    const needle = normKey(name);
    const hit = keys.find((k) => normKey(k).includes(needle));
    if (hit != null) return row[hit];
  }
  return null;
}

export function parseDateCell(value: unknown): string | null {
  if (typeof value === "number") return excelSerialToIso(value);
  if (typeof value === "string") {
    const t = value.trim();
    if (/^\d{4,5}$/.test(t)) return excelSerialToIso(Number(t));
    if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
    // dd/mm/yyyy
    const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) {
      return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    }
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getUTCFullYear();
    const mo = value.getUTCMonth() + 1;
    const d = value.getUTCDate();
    return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  return null;
}

export function daysInMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

export function monthKeyFromDate(iso: string): string {
  return iso.slice(0, 7);
}
