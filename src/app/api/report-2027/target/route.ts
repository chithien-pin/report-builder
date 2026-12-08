import { NextRequest, NextResponse } from "next/server";

import {
  loadPersistedTarget2027,
  savePersistedTarget2027,
} from "@/lib/report2027/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const saved = await loadPersistedTarget2027();
    if (!saved) {
      return NextResponse.json({ savedTarget: null });
    }
    return NextResponse.json({
      savedTarget: {
        filename: saved.filename,
        updatedAt: saved.updatedAt,
        planMonth: saved.target.planMonth,
        employeeCount: saved.target.employees.length,
      },
      target: saved.target,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Load failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const targetFile = form.get("target");
    if (!(targetFile instanceof File)) {
      return NextResponse.json({ error: "Thiếu file chỉ tiêu (target)" }, { status: 400 });
    }

    const persisted = await savePersistedTarget2027(
      Buffer.from(await targetFile.arrayBuffer()),
      targetFile.name,
    );

    return NextResponse.json({
      savedTarget: {
        filename: persisted.filename,
        updatedAt: persisted.updatedAt,
        planMonth: persisted.target.planMonth,
        employeeCount: persisted.target.employees.length,
      },
      target: persisted.target,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload target failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
