// Sliding-window rate limiter to protect Auth, AI & Moderation endpoints against abuse

interface Bucket {
  count: number;
  resetAt: number;
}

const globalForRate = globalThis as unknown as { __cvRateBuckets?: Map<string, Bucket> };
const buckets = globalForRate.__cvRateBuckets ?? new Map<string, Bucket>();
if (process.env.NODE_ENV !== "production") globalForRate.__cvRateBuckets = buckets;

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: maxRequests - entry.count };
}
