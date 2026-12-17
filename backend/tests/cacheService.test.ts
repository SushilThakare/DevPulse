import { cacheService } from '../src/services/cacheService';
import { closeRedis, waitForRedisReady } from '../src/config/redis';

// Unique keys per run so tests never collide with real cached data.
const uniqueKey = (label: string) =>
  `test:cache:${label}:${process.pid}:${Date.now()}:${Math.random().toString(36).slice(2)}`;

beforeAll(async () => {
  const ready = await waitForRedisReady();
  if (!ready) throw new Error('Redis is not running (start it with: redis-server --daemonize yes)');
});

afterAll(async () => {
  await closeRedis();
});

describe('cacheService', () => {
  it('builds namespaced keys', () => {
    expect(cacheService.buildKey.userProfile('sushil')).toBe('github:profile:sushil');
    expect(cacheService.buildKey.userCommits('sushil')).toBe('github:commits:sushil');
  });

  it('returns null on a cache miss', async () => {
    expect(await cacheService.get(uniqueKey('miss'))).toBeNull();
  });

  it('returns exactly what was cached on a hit', async () => {
    const key = uniqueKey('hit');
    const value = { name: 'sushil', tags: ['a', 'b'], nested: { ok: true } };

    await cacheService.set(key, value, 60);
    expect(await cacheService.get(key)).toEqual(value);

    await cacheService.invalidate(key);
  });

  it('invalidates a key', async () => {
    const key = uniqueKey('invalidate');
    await cacheService.set(key, { x: 1 }, 60);

    await cacheService.invalidate(key);

    expect(await cacheService.get(key)).toBeNull();
  });

  it('getOrSet only calls the fetcher on a miss', async () => {
    const key = uniqueKey('getorset');
    const fetcher = jest.fn().mockResolvedValue({ n: 42 });

    expect(await cacheService.getOrSet(key, 60, fetcher)).toEqual({ n: 42 });
    expect(await cacheService.getOrSet(key, 60, fetcher)).toEqual({ n: 42 });
    expect(fetcher).toHaveBeenCalledTimes(1);

    await cacheService.invalidate(key);
  });
});
