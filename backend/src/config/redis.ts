import 'dotenv/config';
import Redis, { type RedisOptions } from 'ioredis';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';

const baseOptions: RedisOptions = {
  connectTimeout: 3_000,
  keepAlive: 10_000,
  // Fail fast instead of queueing commands forever when Redis is down.
  enableOfflineQueue: false,
  maxRetriesPerRequest: 2,
  retryStrategy: (attempt) => Math.min(attempt * 200, 2_000),
};

/** Shared connection for cache reads/writes. */
export const redis = new Redis(REDIS_URL, baseOptions);

let lastErrorLogAt = 0;

redis.on('connect', () => console.log('✅ Redis connected'));
redis.on('ready', () => console.log('✅ Redis ready'));
redis.on('error', (err) => {
  // Throttle logs: ioredis retries every few hundred ms while Redis is down.
  const now = Date.now();
  if (now - lastErrorLogAt >= 10_000) {
    lastErrorLogAt = now;
    console.error(`❌ Redis error: ${err.message}`);
  }
});

export function isRedisReady(): boolean {
  return redis.status === 'ready';
}

export function waitForRedisReady(timeoutMs = 5_000): Promise<boolean> {
  if (isRedisReady()) return Promise.resolve(true);

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      redis.off('ready', onReady);
      resolve(false);
    }, timeoutMs);

    function onReady(): void {
      clearTimeout(timer);
      resolve(true);
    }

    redis.once('ready', onReady);
  });
}

export async function checkRedisConnection(): Promise<boolean> {
  if (!isRedisReady()) return false;
  try {
    return (await redis.ping()) === 'PONG';
  } catch {
    return false;
  }
}

/**
 * BullMQ must NOT reuse the cache client (blocking commands + retry settings differ).
 * Day 8 will use: createRedisConnection('queue') and createRedisConnection('worker').
 */
export function createRedisConnection(role = 'bullmq'): Redis {
  const connection = new Redis(REDIS_URL, {
    ...baseOptions,
    enableOfflineQueue: true,
    maxRetriesPerRequest: null, // required by BullMQ workers
    connectionName: `devpulse:${role}`,
  });

  let lastRoleErrorLogAt = 0;
  connection.on('error', (err) => {
    // Some errors (ECONNREFUSED AggregateError) have an empty message; fall back to the code.
    const detail = err.message || (err as NodeJS.ErrnoException).code || 'connection error';
    const now = Date.now();
    if (now - lastRoleErrorLogAt >= 10_000) {
      lastRoleErrorLogAt = now;
      console.error(`❌ Redis (${role}) error: ${detail}`);
    }
  });

  return connection;
}

export async function closeRedis(): Promise<void> {
  if (redis.status === 'ready') {
    await redis.quit().catch(() => redis.disconnect());
  } else {
    redis.disconnect();
  }
}
