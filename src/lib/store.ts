import 'server-only';
import { getRedis } from '@/lib/redis';

/** Records a query we could not resolve (no IP). Redis errors never reach the user. */
export async function logUnmatched(normalized: string, kind: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.lpush('tc:unmatched', JSON.stringify({ q: normalized, kind, t: Date.now() }));
    await redis.ltrim('tc:unmatched', 0, 9999);
  } catch {}
}

export async function recordVote(mint: string, helpful: boolean): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.hincrby(`tc:votes:${mint}`, helpful ? 'yes' : 'no', 1);
  } catch {}
}
