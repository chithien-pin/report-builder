"use client";

import { ReportScreen2027 } from "@/components/report2027/report-screen-2027";
import { Upload2027 } from "@/components/report2027/upload-2027";
import { useReport2027Store } from "@/lib/report2027/store";

export default function BaoCao2027Page() {
  const ready = useReport2027Store((s) => s.ready);
  const sales = useReport2027Store((s) => s.sales);
  const target = useReport2027Store((s) => s.target);

  if (!ready || sales.length === 0 || !target) {
    return <Upload2027 />;
  }

  return <ReportScreen2027 />;
}
