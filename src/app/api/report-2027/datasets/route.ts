import { NextRequest, NextResponse } from "next/server";

import {
  ensureDatasetIndexFromDisk,
  listSalesDatasets2027,
  saveSalesDataset2027,
} from "@/lib/report2027/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDatasetIndexFromDisk();
    const datasets = await listSalesDatasets2027();
    return NextResponse.json({ datasets });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Load failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const salesFile = form.get("sales");
    if (!(salesFile instanceof File)) {
      return NextResponse.json({ error: "Thiếu file báo cáo (sales)" }, { status: 400 });
    }

    const dataset = await saveSalesDataset2027({
      buffer: Buffer.from(await salesFile.arrayBuffer()),
      filename: salesFile.name,
    });

    return NextResponse.json({
      dataset: {
        meta: dataset.meta,
        productCatalog: dataset.productCatalog,
        sales: dataset.sales,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
