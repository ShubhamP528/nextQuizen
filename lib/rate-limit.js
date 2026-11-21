import "server-only";
import { tooManyRequests } from "./errors";

/**
 * Fixed-window in-memory rate limiter.
 *
 * Good enough for a single instance. When running several instances
 * (e.g. serverless at scale) swap the store for Redis/Upstash — the
 * `rateLimit` signature stays the same.
 */
const buckets = globalThis.__rateBuckets || (globalThis.__rateBuckets = new Map());

export function rateLimit(key, { limit, windowMs }) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    bucket.count += 1;
    if (bucket.count > limit) throw tooManyRequests();
  }

  // Opportunistic cleanup so the map doesn't grow forever
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
}

export function clientIp(req) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}
