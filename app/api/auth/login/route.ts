export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { assertAuthConfiguration, setSessionCookie, signSessionToken, verifyPassword } from "@/lib/auth";
import { store } from "@/lib/store";
import { loginSchema } from "@/lib/validation";
import { rateLimit, requireJson } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const limited = rateLimit(req, "login", 10, 15 * 60 * 1000);
    if (limited) return limited;
    const contentTypeError = requireJson(req);
    if (contentTypeError) return contentTypeError;
    const contentLength = Number(req.headers.get("content-length") ?? "0");
    if (contentLength > 16_384) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 413 });
    assertAuthConfiguration();
    const rawBody = await req.text();
    if (Buffer.byteLength(rawBody, "utf8") > 16_384) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 413 });
    const body = JSON.parse(rawBody);
    const parsed = loginSchema.parse(body);

    const existing = await store.findUserByEmail(parsed.email);
    if (!existing) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.password, existing.password_hash);
    if (!valid) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    const safeUser = {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      role: existing.role,
      created_at: existing.created_at,
    };

    const token = await signSessionToken(safeUser);
    const response = NextResponse.json({ user: safeUser });
    setSessionCookie(response, token);
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}

