export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, handleApiError } from "@/lib/api-utils";
import { store } from "@/lib/store";
import { createReportSchema } from "@/lib/validation";
import { rateLimit, requireJson } from "@/lib/security";

const MAX_BODY_BYTES = 921600; // ~900 KB

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const limitParam = Number(searchParams.get("limit") ?? "6");
    const pageSize = Number.isFinite(limitParam)
      ? Math.min(20, Math.max(1, Math.floor(limitParam)))
      : 6;

    const result = await store.listReports({ page: 1, pageSize });
    const items = result.items.map((rep) => ({
      ...rep,
      tracking_code: "",
      reporter_id: null,
      reporter_name: rep.is_anonymous ? "Anonim" : "Warga",
      photos: rep.photos.length > 0 ? [rep.photos[0]] : [],
      history: undefined,
      admin_note: "",
    }));
    return NextResponse.json({ items, total: result.total });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const limited = rateLimit(req, "create-report", 5, 60 * 60 * 1000);
    if (limited) return limited;
    const contentTypeError = requireJson(req);
    if (contentTypeError) return contentTypeError;
    const contentLength = Number(req.headers.get("content-length") ?? "0");
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Ukuran permintaan melebihi batas maksimal 900 KB." },
        { status: 413 }
      );
    }

    const rawBody = await req.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Ukuran data laporan melebihi batas maksimal 900 KB." },
        { status: 413 }
      );
    }

    const json = JSON.parse(rawBody);
    const parsed = createReportSchema.parse(json);
    const user = await getAuthenticatedUser();

    const created = await store.createReport({
      rth_id: parsed.rth_id,
      reporter_id: user?.id ?? null,
      category: parsed.category,
      description: parsed.description,
      lat: parsed.lat,
      lng: parsed.lng,
      is_anonymous: parsed.is_anonymous,
      photos: parsed.photos,
    });

    return NextResponse.json(
      {
        report: {
          ...created,
          reporter_id: null,
          reporter_name: parsed.is_anonymous ? "Anonim" : "Warga",
        },
        tracking_code: created.tracking_code,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

