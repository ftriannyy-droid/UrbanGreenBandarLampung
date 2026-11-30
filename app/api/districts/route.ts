export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { store } from "@/lib/store";

export async function GET() {
  try {
    const districts = await store.listDistricts();
    return NextResponse.json({ districts });
  } catch (err) {
    return handleApiError(err);
  }
}

