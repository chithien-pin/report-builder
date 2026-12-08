import { NextRequest, NextResponse } from "next/server";

import {
  loadVisitorCounts,
  saveVisitorCountsForMonth,
  upsertVisitorCount,
} from "@/lib/report2027/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const month = req.nextUrl.searchParams.get("month");
    const all = await loadVisitorCounts();
    if (month) {
      return NextResponse.json({
        month,
        counts: all.byMonth[month] ?? {},
        updatedAt: all.updatedAt,
      });
    }
    return NextResponse.json(all);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Load failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      date?: string;
      count?: number | null;
      month?: string;
      counts?: Record<string, number>;
    };

    if (body.month && body.counts) {
      const saved = await saveVisitorCountsForMonth(body.month, body.counts);
      return NextResponse.json({
        month: body.month,
        counts: saved.byMonth[body.month] ?? {},
        updatedAt: saved.updatedAt,
      });
    }

    if (!body.date) {
      return NextResponse.json({ error: "Thiếu date hoặc month+counts" }, { status: 400 });
    }

    const saved = await upsertVisitorCount(body.date, body.count ?? null);
    const month = body.date.slice(0, 7);
    return NextResponse.json({
      month,
      counts: saved.byMonth[month] ?? {},
      updatedAt: saved.updatedAt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Save failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
