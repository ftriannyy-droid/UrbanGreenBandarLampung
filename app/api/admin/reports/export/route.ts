export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { handleApiError, requireAdmin } from "@/lib/api-utils";
import { store } from "@/lib/store";

function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""').replace(/\r?\n/g, " ");
  return `"${escaped}"`;
}

export async function GET() {
  try {
    const auth = await requireAdmin();
    if ("errorResponse" in auth) return auth.errorResponse;

    const reports = await store.listAllReportsForExport();
    const header = [
      "Kode Pelacakan",
      "RTH",
      "Kecamatan",
      "Kategori",
      "Status",
      "Pelapor",
      "Deskripsi",
      "Latitude",
      "Longitude",
      "Catatan Admin",
      "Tanggal Dibuat",
      "Diperbarui",
    ]
      .map(sanitizeCsvCell)
      .join(",");

    const lines = reports.map((r) =>
      [
        r.tracking_code,
        r.rth_name,
        r.district_name ?? "",
        r.category,
        r.status,
        r.is_anonymous ? "Anonim" : r.reporter_name ?? "Warga",
        r.description,
        r.lat,
        r.lng,
        r.admin_note,
        r.created_at,
        r.updated_at,
      ]
        .map(sanitizeCsvCell)
        .join(",")
    );

    const csvContent = "\uFEFF" + [header, ...lines].join("\r\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="laporan-urbangreen.csv"',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

