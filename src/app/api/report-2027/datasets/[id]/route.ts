import { NextRequest, NextResponse } from "next/server";

import { loadSalesDataset2027 } from "@/lib/report2027/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await ctx.params;
    const dataset = await loadSalesDataset2027(id);
    return NextResponse.json({
      dataset: {
        meta: dataset.meta,
        productCatalog: dataset.productCatalog,
        sales: dataset.sales,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Load failed";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}
