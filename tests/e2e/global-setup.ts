import { execSync } from "node:child_process";
import pg from "pg";
import { E2E_ADMIN } from "../../playwright.config";

/** Limpa o banco de TESTE, aplica migrations e o seed (conteúdo, presentes de teste e admin E2E). */
export default async function globalSetup() {
  const url = process.env.TEST_DATABASE_URL!;
  if (!/test/i.test(new URL(url).pathname)) throw new Error("TEST_DATABASE_URL precisa apontar para um banco de teste.");
  const env = { ...process.env, DATABASE_URL: url, DIRECT_DATABASE_URL: url };

  execSync("npx prisma migrate deploy", { stdio: "inherit", env });

  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query(
    `TRUNCATE "Guest", "Reservation", "Gift", "Media", "Rsvp", "SiteContent", "TimelineEvent", "GalleryImage", "AdminSession", "AdminUser", "RateLimit" CASCADE`,
  );
  await client.end();

  execSync("npx tsx prisma/seed.ts", {
    stdio: "inherit",
    env: { ...env, APP_ENV: "test", SEED_EXAMPLES: "1", ADMIN_EMAIL: E2E_ADMIN.email, ADMIN_PASSWORD: E2E_ADMIN.password, ADMIN_NAME: "Admin E2E" },
  });
}
