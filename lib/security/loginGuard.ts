import { createHash, timingSafeEqual } from "crypto";

/**
 * Brute-force and credential-stuffing protection for the disguised portal login.
 * Tracks failures per IP and per normalized account email using a bounded
 * sliding window + exponential backoff + temporary lockout.
 */

interface AttemptRecord {
  count: number;
  firstAttemptAt: number;
  lockedUntil: number;
}

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes lockout
const MAX_STORE_ENTRIES = 5000;

const globalStore = globalThis as unknown as {
  __veLoginGuardStore?: Map<string, AttemptRecord>;
};

const attemptStore =
  globalStore.__veLoginGuardStore ?? new Map<string, AttemptRecord>();

if (!globalStore.__veLoginGuardStore) {
  globalStore.__veLoginGuardStore = attemptStore;
}

function pruneStore(now: number): void {
  if (attemptStore.size > MAX_STORE_ENTRIES) {
    attemptStore.clear();
    return;
  }
  for (const [key, rec] of attemptStore) {
    if (now > rec.lockedUntil && now - rec.firstAttemptAt > WINDOW_MS) {
      attemptStore.delete(key);
    }
  }
}

function getKeys(ip: string, email: string): string[] {
  const keys: string[] = [];
  if (ip && ip !== "unknown") {
    keys.push(`ip:${ip}`);
  }
  if (email) {
    keys.push(`acct:${email.toLowerCase().trim()}`);
  }
  return keys;
}

export function checkLoginAllowed(
  ip: string,
  email: string
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  pruneStore(now);

  let maxRetrySec = 0;
  for (const key of getKeys(ip, email)) {
    const rec = attemptStore.get(key);
    if (!rec) continue;

    if (rec.lockedUntil > now) {
      const sec = Math.ceil((rec.lockedUntil - now) / 1000);
      if (sec > maxRetrySec) maxRetrySec = sec;
    } else if (now - rec.firstAttemptAt > WINDOW_MS) {
      attemptStore.delete(key);
    }
  }

  return {
    allowed: maxRetrySec === 0,
    retryAfterSeconds: maxRetrySec,
  };
}

export function recordFailedLogin(ip: string, email: string): {
  locked: boolean;
  attemptsRemaining: number;
  delayMs: number;
} {
  const now = Date.now();
  pruneStore(now);

  let maxCount = 0;
  let isLocked = false;

  for (const key of getKeys(ip, email)) {
    const existing = attemptStore.get(key);
    if (!existing || now - existing.firstAttemptAt > WINDOW_MS) {
      attemptStore.set(key, {
        count: 1,
        firstAttemptAt: now,
        lockedUntil: 0,
      });
      if (1 > maxCount) maxCount = 1;
    } else {
      const nextCount = existing.count + 1;
      const lockedUntil = nextCount >= MAX_ATTEMPTS ? now + LOCKOUT_MS : 0;
      attemptStore.set(key, {
        count: nextCount,
        firstAttemptAt: existing.firstAttemptAt,
        lockedUntil,
      });
      if (nextCount > maxCount) maxCount = nextCount;
      if (lockedUntil > 0) isLocked = true;
    }
  }

  const delayMs = Math.min(3000, maxCount * 450);
  return {
    locked: isLocked,
    attemptsRemaining: Math.max(0, MAX_ATTEMPTS - maxCount),
    delayMs,
  };
}

export function clearLoginFailures(ip: string, email: string): void {
  for (const key of getKeys(ip, email)) {
    attemptStore.delete(key);
  }
}

/**
 * Constant-time string comparison using SHA-256 digests to prevent
 * timing side-channel leaks regardless of input lengths.
 */
export function constantTimeCompare(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a, "utf8").digest();
  const hashB = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(hashA, hashB);
}
