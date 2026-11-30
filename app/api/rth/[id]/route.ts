export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { handleApiError, isValidUuid } from "@/lib/api-utils";
import { store } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const id = context.params.id;
    if (!isValidUuid(id)) {
      return NextResponse.json(
        { error: "Data RTH tidak ditemukan." },
        { status: 404 }
      );
    }
    const result = await store.getRth(id);
    if (!result) {
      return NextResponse.json(
        { error: "Data RTH tidak ditemukan." },
        { status: 404 }
      );
    }
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

