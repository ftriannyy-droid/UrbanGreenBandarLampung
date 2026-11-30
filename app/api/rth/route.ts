export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { store } from "@/lib/store";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? undefined;
    const category = searchParams.get("category") ?? undefined;
    const district = searchParams.get("district") ?? undefined;
    const condition = searchParams.get("condition") ?? undefined;

    const items = await store.listRth({ q, category, district, condition });
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

