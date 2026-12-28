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
    return null;
  }

  const client = new Redis({
    url: url!.trim(),
    token: token!.trim(),
  });

  globalForRedis.__lf_upstash_redis__ = client;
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
    return { allowed: true, remaining: limit };
  }

  try {
    const pipeline = redis.pipeline();
    pipeline.incr(key);
    pipeline.expire(key, windowSeconds, "NX");
    const [count] = await pipeline.exec<[number, number]>();
    const current = Number(count) || 0;
    return {
      allowed: current <= limit,
      remaining: Math.max(0, limit - current),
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
    const value = await redis.get<string>(`${USERNAME_KEY_PREFIX}${username}`);
    if (value === "1") return true;
    if (value === "0") return false;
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
    await redis.set(`${USERNAME_KEY_PREFIX}${username}`, exists ? "1" : "0", {
      ex: exists ? USERNAME_FOUND_TTL_S : USERNAME_MISS_TTL_S,
    });
  } catch (error) {
    console.error("[redis] Username cache write failed:", error);
  }
}

export async function deleteUsernameFromRedis(username: string): Promise<void> {
  if (!redis || !username) return;

  try {
    await redis.del(`${USERNAME_KEY_PREFIX}${username}`);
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
          if (value === null || value === undefined) return null;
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
          } else {
            await redis.set(`lf:auth:${key}`, value);
          }
        } catch (error) {
          console.error("[redis] Auth storage set failed:", error);
        }
      },
      delete: async (key: string): Promise<void> => {
        try {
          await redis.del(`lf:auth:${key}`);
        } catch (error) {
          console.error("[redis] Auth storage delete failed:", error);
        }
      },
    }
  : undefined;
