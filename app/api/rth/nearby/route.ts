export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { store } from "@/lib/store";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = Number(searchParams.get("lat"));
    const lng = Number(searchParams.get("lng"));
    const radiusRaw = searchParams.get("radius_km");
    const radiusKm = radiusRaw ? Number(radiusRaw) : 5;

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json(
        { error: "Parameter koordinat lat dan lng tidak valid." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 100) {
      return NextResponse.json(
        { error: "Parameter radius_km harus antara 0.1 hingga 100 km." },
        { status: 400 }
      );
    }

    const items = await store.nearby(lat, lng, radiusKm);
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

