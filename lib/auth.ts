import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SafeUser, UserRole } from "./types";

export const SESSION_COOKIE_NAME = "ug_session";
const DEVELOPMENT_JWT_SECRET = "urbangreen-local-development-only-secret";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getJwtSecretBytes(): Uint8Array {
  const envSecret = process.env.JWT_SECRET?.trim();

  // Never use a predictable fallback key in a deployed production environment.
  // A static fallback would allow anyone who knows the source code to forge sessions.
  if (process.env.NODE_ENV === "production") {
    if (!envSecret || envSecret.length < 32) {
      throw new Error(
        "Konfigurasi keamanan belum lengkap: JWT_SECRET wajib diisi minimal 32 karakter."
      );
    }
    return new TextEncoder().encode(envSecret);
  }

  if (envSecret && envSecret.length >= 16) {
    return new TextEncoder().encode(envSecret);
  }

  // Development-only fallback keeps local demo setup simple.
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (dbUrl) {
    const derived = crypto
      .createHash("sha256")
      .update(`urbangreen-local-jwt:${dbUrl}`)
      .digest("hex");
    return new TextEncoder().encode(derived);
  }
  return new TextEncoder().encode(DEVELOPMENT_JWT_SECRET);
}

export function assertAuthConfiguration(): void {
  // Resolve the secret before creating accounts or attempting authentication.
  getJwtSecretBytes();
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
}

export async function signSessionToken(user: SafeUser): Promise<string> {
  return new SignJWT({
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecretBytes());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      (payload.role !== "warga" && payload.role !== "admin")
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifySessionToken(token);
  } catch {
    return null;
  }
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

