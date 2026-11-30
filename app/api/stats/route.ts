export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { store } from "@/lib/store";

export async function GET() {
  try {
    const data = await store.stats();
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}

