import 'dotenv/config';
import { closeRedis, redis, waitForRedisReady } from '../config/redis';
import { cacheService } from '../services/cacheService';

let failures = 0;

function check(label: string, passed: boolean, detail?: string): void {
  const suffix = detail ? ` — ${detail}` : '';
  console.log(`${passed ? '✅' : '❌'} ${label}${suffix}`);
  if (!passed) failures += 1;
}

async function main(): Promise<void> {
  console.log('🧪 Redis + CacheService verification\n');

  const ready = await waitForRedisReady();
  if (!ready) {
    console.error('❌ Redis is not reachable. Start it with: brew services start redis');
    console.error(`   REDIS_URL = ${process.env.REDIS_URL ?? 'redis://localhost:6379'}`);
    process.exitCode = 1;
    return;
  }

  check('Redis PING', (await redis.ping()) === 'PONG');

  const key = `cache-test:${Date.now()}`;
  const payload = { id: 'usr_123', name: 'Sushil', nested: { ok: true }, at: Date.now() };

  await cacheService.set(key, payload, 60);
  const cached = await cacheService.get<typeof payload>(key);
  check('set() then get() round-trips JSON', JSON.stringify(cached) === JSON.stringify(payload));

  const ttl = await redis.ttl(key);
  check('TTL is applied', ttl > 0 && ttl <= 60, `${ttl}s`);

  check('get() returns null on miss', (await cacheService.get('cache-test:missing')) === null);

  await cacheService.invalidate(key);
  check('invalidate() removes the key', (await cacheService.get(key)) === null);

  await redis.set('cache-test:corrupt', '{not-valid-json', 'EX', 30);
  check('corrupt JSON returns null', (await cacheService.get('cache-test:corrupt')) === null);
  check('corrupt key is deleted', (await redis.exists('cache-test:corrupt')) === 0);

  let fetches = 0;
  const fetcher = async (): Promise<{ n: number }> => {
    fetches += 1;
    return { n: 1 };
  };
  await cacheService.getOrSet('cache-test:get-or-set', 30, fetcher);
  await cacheService.getOrSet('cache-test:get-or-set', 30, fetcher);
  check('getOrSet() only fetches once', fetches === 1);
  await cacheService.invalidate('cache-test:get-or-set');

  check(
    'buildKey.userProfile()',
    cacheService.buildKey.userProfile('sushil') === 'github:profile:sushil'
  );

  console.log(
    failures === 0 ? '\n🎉 All Redis + cache checks passed\n' : `\n❌ ${failures} check(s) failed\n`
  );
  process.exitCode = failures === 0 ? 0 : 1;
}

main()
  .catch((err) => {
    console.error('❌ Verification crashed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeRedis();
  });
