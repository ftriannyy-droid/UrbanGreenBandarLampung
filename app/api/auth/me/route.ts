export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getAuthenticatedUser, handleApiError } from "@/lib/api-utils";
import { clearSessionCookie, getSessionFromCookies } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ user: null });
    }
    const user = await getAuthenticatedUser();
    if (!user) {
      const response = NextResponse.json({ user: null });
      clearSessionCookie(response);
      return response;
    }
    return NextResponse.json({ user });
  } catch (err) {
    return handleApiError(err);
  }
}

