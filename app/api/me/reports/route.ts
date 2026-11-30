export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { handleApiError, requireUser } from "@/lib/api-utils";
import { store } from "@/lib/store";

export async function GET() {
  try {
    const auth = await requireUser();
    if ("errorResponse" in auth) return auth.errorResponse;

    const result = await store.listReports({
      reporterId: auth.user.id,
      page: 1,
      pageSize: 100,
    });
    return NextResponse.json({ items: result.items, total: result.total });
  } catch (err) {
    return handleApiError(err);
  }
}

