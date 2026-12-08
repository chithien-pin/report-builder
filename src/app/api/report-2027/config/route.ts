import { NextRequest, NextResponse } from "next/server";

import { loadTranBaoConfig, saveTranBaoConfig } from "@/lib/report2027/storage";
import type { TranBaoConfig } from "@/lib/report2027/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await loadTranBaoConfig();
    return NextResponse.json({ config });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Load failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as { config?: TranBaoConfig };
    if (!body.config) {
      return NextResponse.json({ error: "Thiếu config" }, { status: 400 });
    }
    const config = await saveTranBaoConfig(body.config);
    return NextResponse.json({ config });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Save failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
