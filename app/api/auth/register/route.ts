export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { assertAuthConfiguration, hashPassword, setSessionCookie, signSessionToken } from "@/lib/auth";
import { store } from "@/lib/store";
import { registerSchema } from "@/lib/validation";
import { rateLimit, requireJson } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const limited = rateLimit(req, "register", 5, 60 * 60 * 1000);
    if (limited) return limited;
    const contentTypeError = requireJson(req);
    if (contentTypeError) return contentTypeError;
    const contentLength = Number(req.headers.get("content-length") ?? "0");
    if (contentLength > 16_384) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 413 });
    assertAuthConfiguration();
    const rawBody = await req.text();
    if (Buffer.byteLength(rawBody, "utf8") > 16_384) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 413 });
    const body = JSON.parse(rawBody);
    const parsed = registerSchema.parse(body);

    const passwordHash = await hashPassword(parsed.password);
    const user = await store.createUser({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
    });

    const token = await signSessionToken(user);
    const response = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(response, token);
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}

