import { createClient } from 'redis';
import { logger } from '../utils/logger.js';

const localCache = new Map();
let client;
let connection;

function redisClient() {
  if (!process.env.REDIS_URL) return null;
  if (!client) {
    client = createClient({
      url: process.env.REDIS_URL,
      socket: {
        connectTimeout: 500,
        reconnectStrategy: (retries) => retries > 2 ? false : Math.min(retries * 100, 300),
      },
    });
    client.on('error', (error) => logger.warn(`Redis cache unavailable: ${error.message}`));
    connection = client.connect().catch((error) => {
      logger.warn(`Redis connection failed; using local cache: ${error.message}`);
      return null;
    });
  }
  return client;
}

export const cacheService = {
  async get(key) {
    const redis = redisClient();
    if (redis) {
      try {
        await connection;
        if (redis.isReady) {
          const value = await redis.get(key);
          return value === null ? null : JSON.parse(value);
        }
      } catch (error) { logger.warn(`Redis read failed: ${error.message}`); }
    }
    const item = localCache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiry) { localCache.delete(key); return null; }
    return item.data;
  },
  async set(key, data, ttlSeconds = 60) {
    localCache.set(key, { data, expiry: Date.now() + ttlSeconds * 1000 });
    const redis = redisClient();
    if (redis) {
      try {
        await connection;
        if (redis.isReady) await redis.set(key, JSON.stringify(data), { EX: ttlSeconds });
      } catch (error) { logger.warn(`Redis write failed: ${error.message}`); }
    }
  },
  async clear(pattern) {
    for (const key of localCache.keys()) if (key.startsWith(pattern)) localCache.delete(key);
    const redis = redisClient();
    if (!redis) return;
    try {
      await connection;
      if (!redis.isReady) return;
      for await (const key of redis.scanIterator({ MATCH: `${pattern}*`, COUNT: 100 })) await redis.del(key);
    } catch (error) { logger.warn(`Redis invalidation failed: ${error.message}`); }
  },
};
