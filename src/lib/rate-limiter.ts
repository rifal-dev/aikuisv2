// ─── In-Memory Rate Limiter ─────────────────────────────────────────────────
// Batas: MAX_REQUESTS request per WINDOW_MS milidetik per user UID

const MAX_REQUESTS = 5;
const WINDOW_MS = 60 * 1000; // 1 menit

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Auto-cleanup setiap 2 menit
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now > entry.resetAt) {
      store.delete(key);
    }
  }
}, 2 * 60 * 1000);

/**
 * Cek apakah user masih boleh melakukan request.
 * @returns { allowed: boolean, remaining: number, retryAfterMs: number }
 */
export function checkRateLimit(userId: string): {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
} {
  const now = Date.now();
  const entry = store.get(userId);

  // Belum pernah request atau window sudah expired
  if (!entry || now > entry.resetAt) {
    store.set(userId, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: MAX_REQUESTS - 1, retryAfterMs: 0 };
  }

  // Masih dalam window
  if (entry.count < MAX_REQUESTS) {
    entry.count++;
    return { allowed: true, remaining: MAX_REQUESTS - entry.count, retryAfterMs: 0 };
  }

  // Sudah melebihi batas
  return {
    allowed: false,
    remaining: 0,
    retryAfterMs: entry.resetAt - now,
  };
}
