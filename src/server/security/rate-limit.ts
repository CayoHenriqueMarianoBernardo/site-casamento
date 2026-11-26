import "server-only";
import { db } from "../db";

/**
 * Rate limit de janela fixa persistido no Postgres (funciona entre instâncias serverless).
 * Retorna true se a ação é permitida.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  if (process.env.DISABLE_RATE_LIMIT === "1" && process.env.APP_ENV === "test") return true;
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() THEN now() + make_interval(secs => ${windowSeconds}) ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  return (rows[0]?.count ?? 0) <= limit;
}
