import { Redis } from "@upstash/redis";

function isValidEnv(value?: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed !== "" &&
    trimmed !== "mock" &&
    !trimmed.startsWith("your-")
  );
}

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

const globalForRedis = globalThis as unknown as {
  __lf_upstash_redis__?: Redis | null;
};

/**
 * Shared Upstash Redis client (HTTP-based, safe in Node and Edge runtimes).
 * Returns `null` when `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are
 * unset or mocked, so local dev and builds continue working with zero setup.
 */
export const redis: Redis | null = (() => {
  if (globalForRedis.__lf_upstash_redis__ !== undefined) {
    return globalForRedis.__lf_upstash_redis__;
  }

  if (!isValidEnv(url) || !isValidEnv(token)) {
    globalForRedis.__lf_upstash_redis__ = null;
    console.log("[redis] Not configured (UPSTASH_REDIS_REST_URL/TOKEN missing or mock) — Redis calls are no-ops");
    return null;
  }

  const client = new Redis({
    url: url!.trim(),
    token: token!.trim(),
  });

  globalForRedis.__lf_upstash_redis__ = client;
  console.log("[redis] Client initialized");
  return client;
})();

export function isRedisConfigured(): boolean {
  return redis !== null;
}

/**
 * Fixed-window rate limiter using a single Redis pipeline (1 HTTP roundtrip).
 * Fails open when Redis is unconfigured or unreachable so legitimate traffic
 * is never blocked by a cache outage.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number }> {
  if (!redis) {
    console.log(`[redis] checkRateLimit SKIPPED (not configured) key=${key}`);
    return { allowed: true, remaining: limit };
  }

  try {
    console.log(`[redis] checkRateLimit INCR key=${key} limit=${limit} window=${windowSeconds}s`);
    const pipeline = redis.pipeline();
    pipeline.incr(key);
    pipeline.expire(key, windowSeconds, "NX");
    const [count] = await pipeline.exec<[number, number]>();
    const current = Number(count) || 0;
    const allowed = current <= limit;
    const remaining = Math.max(0, limit - current);
    console.log(`[redis] checkRateLimit RESULT key=${key} count=${current} allowed=${allowed} remaining=${remaining}`);
    return {
      allowed,
      remaining,
    };
  } catch (error) {
    console.error("[redis] Rate limit check failed:", error);
    return { allowed: true, remaining: limit };
  }
}

const USERNAME_KEY_PREFIX = "lf:u:";
const USERNAME_FOUND_TTL_S = 60 * 60 * 24; // 24 hours (invalidated on rename/update)
const USERNAME_MISS_TTL_S = 60; // 1 minute

export async function getUsernameExistsFromRedis(
  username: string,
): Promise<boolean | null> {
  if (!redis || !username) return null;

  try {
    const redisKey = `${USERNAME_KEY_PREFIX}${username}`;
    const value = await redis.get<string>(redisKey);
    if (value === "1") {
      console.log(`[redis] GET ${redisKey} => HIT (exists=true)`);
      return true;
    }
    if (value === "0") {
      console.log(`[redis] GET ${redisKey} => HIT (exists=false)`);
      return false;
    }
    console.log(`[redis] GET ${redisKey} => MISS`);
    return null;
  } catch (error) {
    console.error("[redis] Username lookup failed:", error);
    return null;
  }
}

export async function setUsernameExistsInRedis(
  username: string,
  exists: boolean,
): Promise<void> {
  if (!redis || !username) return;

  try {
    const redisKey = `${USERNAME_KEY_PREFIX}${username}`;
    const ttl = exists ? USERNAME_FOUND_TTL_S : USERNAME_MISS_TTL_S;
    await redis.set(redisKey, exists ? "1" : "0", { ex: ttl });
    console.log(`[redis] SET ${redisKey}=${exists ? "1" : "0"} ttl=${ttl}s`);
  } catch (error) {
    console.error("[redis] Username cache write failed:", error);
  }
}

export async function deleteUsernameFromRedis(username: string): Promise<void> {
  if (!redis || !username) return;

  try {
    const redisKey = `${USERNAME_KEY_PREFIX}${username}`;
    await redis.del(redisKey);
    console.log(`[redis] DEL ${redisKey}`);
  } catch (error) {
    console.error("[redis] Username cache invalidation failed:", error);
  }
}

/**
 * Better Auth `secondaryStorage` adapter backed by Upstash Redis.
 * Keeps session lookups off PostgreSQL on dashboard/API requests.
 */
export const betterAuthSecondaryStorage = redis
  ? {
      get: async (key: string): Promise<string | null> => {
        try {
          const value = await redis.get<string | Record<string, unknown>>(
            `lf:auth:${key}`,
          );
          if (value === null || value === undefined) {
            console.log(`[redis] AUTH GET lf:auth:${key} => MISS`);
            return null;
          }
          console.log(`[redis] AUTH GET lf:auth:${key} => HIT`);
          return typeof value === "string" ? value : JSON.stringify(value);
        } catch (error) {
          console.error("[redis] Auth storage get failed:", error);
          return null;
        }
      },
      set: async (key: string, value: string, ttl?: number): Promise<void> => {
        try {
          if (typeof ttl === "number" && ttl > 0) {
            await redis.set(`lf:auth:${key}`, value, { ex: ttl });
            console.log(`[redis] AUTH SET lf:auth:${key} ttl=${ttl}s`);
          } else {
            await redis.set(`lf:auth:${key}`, value);
            console.log(`[redis] AUTH SET lf:auth:${key} (no ttl)`);
          }
        } catch (error) {
          console.error("[redis] Auth storage set failed:", error);
        }
      },
      delete: async (key: string): Promise<void> => {
        try {
          await redis.del(`lf:auth:${key}`);
          console.log(`[redis] AUTH DEL lf:auth:${key}`);
        } catch (error) {
          console.error("[redis] Auth storage delete failed:", error);
        }
      },
    }
  : undefined;
