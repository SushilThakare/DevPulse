import { isRedisReady, redis } from '../config/redis';

const DEFAULT_TTL_SECONDS = 300;

export const CACHE_TTL = {
  profile: 300,
  repos: 300,
  activity: 180,
} as const;

function logCacheError(action: string, key: string, err: unknown): void {
  const message = err instanceof Error ? err.message : String(err);
  console.warn(`[Cache] ${action} failed for "${key}": ${message}`);
}

export const cacheService = {
  isReady: isRedisReady,

  async get<T>(key: string): Promise<T | null> {
    // Cache is best-effort: never let a dead Redis break a request.
    if (!isRedisReady()) return null;

    try {
      const raw = await redis.get(key);
      if (raw === null) return null;

      try {
        return JSON.parse(raw) as T;
      } catch {
        console.warn(`[Cache] Corrupt JSON at "${key}" — deleting key`);
        await redis.del(key).catch(() => undefined);
        return null;
      }
    } catch (err) {
      logCacheError('GET', key, err);
      return null;
    }
  },

  async set(
    key: string,
    value: unknown,
    ttlSeconds: number = DEFAULT_TTL_SECONDS
  ): Promise<void> {
    if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
      console.warn(`[Cache] Ignoring SET for "${key}": invalid TTL ${ttlSeconds}`);
      return;
    }
    if (!isRedisReady()) return;

    try {
      await redis.set(key, JSON.stringify(value), 'EX', Math.floor(ttlSeconds));
    } catch (err) {
      logCacheError('SET', key, err);
    }
  },

  async invalidate(key: string): Promise<void> {
    if (!isRedisReady()) return;
    try {
      await redis.del(key);
    } catch (err) {
      logCacheError('DEL', key, err);
    }
  },

  async invalidateMany(keys: string[]): Promise<void> {
    if (keys.length === 0 || !isRedisReady()) return;
    try {
      await redis.del(...keys);
    } catch (err) {
      logCacheError('DEL', keys.join(', '), err);
    }
  },

  /** Cache-aside helper: return cached value, otherwise fetch → store → return. */
  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>
  ): Promise<T> {
    const cached = await cacheService.get<T>(key);
    if (cached !== null) {
      console.log(`[Cache HIT] ${key}`);
      return cached;
    }

    console.log(`[Cache MISS] ${key}`);
    const fresh = await fetcher();
    await cacheService.set(key, fresh, ttlSeconds);
    return fresh;
  },

  buildKey: {
    userProfile: (username: string) => `github:profile:${username}`,
    userRepos: (username: string) => `github:repos:${username}`,
    userActivity: (username: string) => `github:activity:${username}`,
    userCommits: (username: string) => `github:commits:${username}`,
    dashboardStats: (username: string) => `github:stats:${username}`,
  },
};
