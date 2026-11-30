export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { handleApiError, isValidUuid, requireAdmin } from "@/lib/api-utils";
import { store } from "@/lib/store";
import { upsertRthSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if ("errorResponse" in auth) return auth.errorResponse;

    const body = await req.json();
    const parsed = upsertRthSchema.parse(body);
    const created = await store.upsertRth({
      name: parsed.name,
      category: parsed.category,
      district_id: parsed.district_id,
      address: parsed.address,
      area_m2: parsed.area_m2,
      facilities: parsed.facilities,
      condition: parsed.condition,
      description: parsed.description,
      lat: parsed.lat,
      lng: parsed.lng,
      hours: parsed.hours,
    });
    return NextResponse.json({ rth: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if ("errorResponse" in auth) return auth.errorResponse;

    const body = await req.json();
    const parsed = upsertRthSchema.parse(body);
    if (!parsed.id || !isValidUuid(parsed.id)) {
      return NextResponse.json(
        { error: "ID RTH wajib diisi dan harus valid." },
        { status: 400 }
      );
    }

    const updated = await store.upsertRth(parsed);
    return NextResponse.json({ rth: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if ("errorResponse" in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    let id = searchParams.get("id")?.trim() ?? "";
    if (!id) {
      try {
        const body = await req.json();
        if (body && typeof body.id === "string") {
          id = body.id.trim();
        }
      } catch {
        // Ignore empty body
      }
    }

    if (!id || !isValidUuid(id)) {
      return NextResponse.json(
        { error: "ID RTH tidak valid." },
        { status: 400 }
      );
    }

    const deleted = await store.softDeleteRth(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Data RTH tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

