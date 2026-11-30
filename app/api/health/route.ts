export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { store } from "@/lib/store";

export async function GET() {
  try {
    const mode = await store.getMode();
    return NextResponse.json({ ok: true, mode });
  } catch {
    return NextResponse.json({ ok: true, mode: "demo" });
  }
}

