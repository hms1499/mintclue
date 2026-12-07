import 'server-only';
import { Ratelimit } from '@upstash/ratelimit';
import { getRedis } from '@/lib/redis';

let limiter: Ratelimit | null | undefined;

/** 20 requests a minute per IP. shortcut: no per-IP limit without Redis, add one if Redis is ever dropped. */
export async function checkRate(headers: Headers): Promise<{ ok: true } | { ok: false; retryAfterSec: number }> {
  if (limiter === undefined) {
    const redis = getRedis();
    limiter = redis ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(20, '1 m'), prefix: 'tc:rl' }) : null;
  }
  if (!limiter) return { ok: true };
  const ip = headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  try {
    const r = await limiter.limit(ip);
    return r.success ? { ok: true } : { ok: false, retryAfterSec: Math.max(1, Math.ceil((r.reset - Date.now()) / 1000)) };
  } catch {
    return { ok: true }; // Redis down: the app keeps working
  }
}
