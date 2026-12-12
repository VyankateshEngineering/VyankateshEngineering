// Bounded in-memory sliding-window rate limiter for single Node processes / isolates.
// Automatically prunes expired entries and enforces a hard cap against memory exhaustion.

type RateLimitRecord = {
  count: number;
  resetTime: number;
};

const MAX_STORE_SIZE = 10_000;
const store = new Map<string, RateLimitRecord>();

function cleanup(now: number) {
  if (store.size > MAX_STORE_SIZE) {
    store.clear();
    return;
  }
  for (const [k, rec] of store) {
    if (now > rec.resetTime) {
      store.delete(k);
    }
  }
}

export function rateLimit(ip: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (store.size > 500) {
    cleanup(now);
  }
  const record = store.get(ip);

  if (!record || now > record.resetTime) {
    store.set(ip, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count += 1;
  store.set(ip, record);
  return true;
}
