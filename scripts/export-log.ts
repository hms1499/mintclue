/** `npm run export-log`: writes data/unmatched-<date>.json and data/votes-<date>.json from Upstash. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { getRedis } from '../src/lib/redis';

process.loadEnvFile('.env.local');

async function main() {
  const redis = getRedis();
  if (!redis) throw new Error('No Redis configured (UPSTASH_REDIS_REST_* or KV_REST_API_* in .env.local)');
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync('data', { recursive: true });

  const unmatched = await redis.lrange('tc:unmatched', 0, -1);
  writeFileSync(`data/unmatched-${date}.json`, JSON.stringify(unmatched, null, 1));

  const votes: Record<string, unknown> = {};
  let cursor: string | number = 0;
  do {
    const [next, keys]: [string | number, string[]] = await redis.scan(cursor, { match: 'tc:votes:*', count: 200 });
    for (const k of keys) votes[k.replace('tc:votes:', '')] = await redis.hgetall(k);
    cursor = next;
  } while (String(cursor) !== '0');
  writeFileSync(`data/votes-${date}.json`, JSON.stringify(votes, null, 1));
  console.log(`unmatched: ${unmatched.length}, tokens with votes: ${Object.keys(votes).length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
