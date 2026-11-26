import "server-only";
import { z } from "zod";

const schema = z.object({
  APP_ENV: z.enum(["demo", "development", "production", "test"]).default("production"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL não configurada"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET precisa de ao menos 32 caracteres"),
  APP_URL: z.union([z.url().refine(v => ["http:", "https:"].includes(new URL(v).protocol)), z.literal("")]).optional(),
});

let cached: z.infer<typeof schema> | null = null;

export function env() {
  if (!cached) cached = schema.parse(process.env);
  return cached;
}

export const isDemo = () => env().APP_ENV === "test";
