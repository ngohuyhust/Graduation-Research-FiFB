import type { NextFunction, Request, Response } from "express";
import * as redisClient from "../redis/client";

export function responseCache(ttl: number, prefix: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const key = `${prefix}:${req.originalUrl}`;
    try {
      const redis = await redisClient.getRedisClient();
      if (!redis) return next();
      const cached = await redis.get(key);
      if (cached) {
        const body = typeof cached === "string" ? JSON.parse(cached) : cached;
        res.setHeader("X-Cache", "HIT");
        res.json(body);
        return;
      }

      const json = res.json.bind(res);
      res.json = (body: unknown) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          res.setHeader("X-Cache", "MISS");
          void Promise.resolve()
            .then(() => redis.set(key, JSON.stringify(body), { EX: ttl }))
            .catch(() => {});
        }
        return json(body);
      };
    } catch {
      // Redis is optional. Serve the uncached response on read or parse failure.
    }
    next();
  };
}
