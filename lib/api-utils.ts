import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getSessionFromCookies } from "./auth";
import { store, StoreError } from "./store";
import { SafeUser } from "./types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof StoreError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const first = err.errors[0];
    return NextResponse.json(
      { error: first?.message || "Data masukan tidak valid." },
      { status: 400 }
    );
  }
  if (err instanceof SyntaxError) {
    return NextResponse.json(
      { error: "Format JSON tidak valid." },
      { status: 400 }
    );
  }
  console.error("API Error:", err);
  return NextResponse.json(
    { error: "Terjadi kesalahan pada server. Silakan coba lagi." },
    { status: 500 }
  );
}

export async function getAuthenticatedUser(): Promise<SafeUser | null> {
  const session = await getSessionFromCookies();
  if (!session) return null;
  const user = await store.findUserById(session.sub);
  return user;
}

export async function requireUser(): Promise<
  { user: SafeUser } | { errorResponse: NextResponse }
> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function requireAdmin(): Promise<
  { user: SafeUser } | { errorResponse: NextResponse }
> {
  const auth = await requireUser();
  if ("errorResponse" in auth) return auth;
  if (auth.user.role !== "admin") {
    return {
      errorResponse: NextResponse.json(
        { error: "Akses ditolak. Khusus administrator." },
        { status: 403 }
      ),
    };
  }
  return { user: auth.user };
}

