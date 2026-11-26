/** Runs only against explicitly local audit databases. Does not touch the configured app database. */
import "dotenv/config";
import { spawnSync } from "node:child_process";
import pg from "pg";

async function main() {
  const source = new URL(process.env.TEST_DATABASE_URL || "");
  if (source.hostname !== "localhost" || !/test/i.test(source.pathname)) throw new Error("Only a local test database is allowed.");
  const target = new URL(source);
  target.pathname = `/nosso_dia_restore_test_${Date.now()}`;
  const adminUrl = new URL(source);
  adminUrl.pathname = "/postgres";
  const client = new pg.Client({ connectionString: adminUrl.toString() });
  await client.connect();
  await client.query(`CREATE DATABASE "${target.pathname.slice(1)}"`);
  await client.end();
  const env = { ...process.env, DATABASE_URL: source.toString(), DIRECT_DATABASE_URL: source.toString(), RESTORE_DATABASE_URL: target.toString() };
  const cli = process.platform === "win32" ? "node_modules/tsx/dist/cli.mjs" : "node_modules/tsx/dist/cli.mjs";
  for (const args of [["scripts/backup.ts", "backups/recovery-test.dump"], ["scripts/restore.ts", "backups/recovery-test.dump"]]) {
    const result = spawnSync(process.execPath, [cli, ...args], { env, stdio: "inherit", windowsHide: true });
    if (result.status !== 0) throw new Error("Backup or recovery failed.");
  }
  const original = new pg.Client({ connectionString: source.toString() });
  const restored = new pg.Client({ connectionString: target.toString() });
  await Promise.all([original.connect(), restored.connect()]);
  try {
    for (const table of ["Guest", "Rsvp", "Gift", "Reservation", "Media", "SiteContent", "TimelineEvent", "GalleryImage", "AdminUser", "AdminSession", "RateLimit", "_prisma_migrations"]) {
      const query = `SELECT md5(COALESCE(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text), '')) AS digest, count(*)::int AS count FROM "${table}" t`;
      const [before, after] = await Promise.all([original.query(query), restored.query(query)]);
      if (JSON.stringify(before.rows) !== JSON.stringify(after.rows)) throw new Error(`Recovery mismatch: ${table}`);
      console.log(`${table}: ${before.rows[0].count} rows, exact data match`);
    }
  } finally { await Promise.all([original.end(), restored.end()]); }
  console.log(`Recovery verified. Isolated local recovery database retained: ${target.pathname.slice(1)}`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
