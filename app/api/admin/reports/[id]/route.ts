export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { handleApiError, isValidUuid, requireAdmin } from "@/lib/api-utils";
import { store } from "@/lib/store";
import { updateReportStatusSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const auth = await requireAdmin();
    if ("errorResponse" in auth) return auth.errorResponse;

    const id = context.params.id;
    if (!isValidUuid(id)) {
      return NextResponse.json(
        { error: "ID laporan tidak valid." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = updateReportStatusSchema.parse(body);

    const updated = await store.updateReportStatus(
      id,
      parsed.action,
      parsed.note
    );
    return NextResponse.json({ report: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

