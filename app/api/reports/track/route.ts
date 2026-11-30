export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { store } from "@/lib/store";
import { rateLimit } from "@/lib/security";

export async function GET(req: NextRequest) {
  try {
    const limited = rateLimit(req, "track-report", 30, 60 * 1000);
    if (limited) return limited;
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code")?.trim() ?? "";
    if (!code) {
      return NextResponse.json(
        { error: "Masukkan kode pelacakan laporan." },
        { status: 400 }
      );
    }

    const report = await store.trackReport(code);
    if (!report) {
      return NextResponse.json(
        { error: "Kode laporan tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ report });
  } catch (err) {
    return handleApiError(err);
  }
}

