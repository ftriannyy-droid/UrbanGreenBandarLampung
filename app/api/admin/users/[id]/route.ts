export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { handleApiError, isValidUuid, requireAdmin } from "@/lib/api-utils";
import { store } from "@/lib/store";
import { setUserRoleSchema } from "@/lib/validation";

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
        { error: "ID pengguna tidak valid." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = setUserRoleSchema.parse(body);

    if (id === auth.user.id && parsed.role !== "admin") {
      return NextResponse.json(
        { error: "Anda tidak dapat menurunkan peran akun Anda sendiri." },
        { status: 400 }
      );
    }

    const updated = await store.setUserRole(id, parsed.role);
    if (!updated) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

