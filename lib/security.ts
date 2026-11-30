import { NextRequest, NextResponse } from "next/server";

/** Lightweight per-instance abuse guard. Use an edge/WAF or shared store for
 * distributed enforcement across serverless instances. */
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function rateLimit(
  req: NextRequest,
  key: string,
  limit: number,
  windowMs: number
): NextResponse | null {
  const now = Date.now();
  const forwardedParts = req.headers.get("x-forwarded-for")?.split(",");
  const forwarded = forwardedParts?.[forwardedParts.length - 1]?.trim();
  const ip = req.headers.get("x-real-ip")?.trim() || forwarded || "unknown";
  const bucketKey = `${key}:${ip}`;
  let bucket = buckets.get(bucketKey);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(bucketKey, bucket);
  }
  bucket.count += 1;

  // Opportunistic cleanup keeps this map bounded on long-lived instances.
  if (buckets.size > 5000) {
    buckets.forEach((entry, entryKey) => {
      if (entry.resetAt <= now) buckets.delete(entryKey);
    });
  }
  if (buckets.size > 10000) {
    const overflowKey = `${key}:overflow`;
    const overflow = buckets.get(overflowKey) ?? { count: 0, resetAt: now + windowMs };
    overflow.count += 1;
    buckets.set(overflowKey, overflow);
    if (overflow.count > limit) {
      return NextResponse.json({ error: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat." }, { status: 429 });
    }
  }

  if (bucket.count > limit) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))) },
      }
    );
  }
  return null;
}

export function requireJson(req: NextRequest): NextResponse | null {
  const contentType = req.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return NextResponse.json(
      { error: "Content-Type harus application/json." },
      { status: 415 }
    );
  }
  return null;
}
