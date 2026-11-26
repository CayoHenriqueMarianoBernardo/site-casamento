import "dotenv/config";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import pg from "pg";

async function main() {
  const target = process.env.RESTORE_DATABASE_URL;
  const file = process.argv[2];
  if (!target || !file || !existsSync(file)) throw new Error("Configure RESTORE_DATABASE_URL e informe o arquivo .dump.");
  const dest = new URL(target);
  for (const value of [process.env.DATABASE_URL, process.env.DIRECT_DATABASE_URL]) {
    if (!value) continue;
    const source = new URL(value);
    if (source.hostname.replace("-pooler", "") === dest.hostname.replace("-pooler", "") && source.port === dest.port && source.pathname === dest.pathname) throw new Error("A recuperação deve usar OUTRO banco.");
  }
  const client = new pg.Client({ connectionString: target });
  await client.connect();
  try {
    const { rows } = await client.query("SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema')");
    if (rows[0].count > 0) throw new Error("Recuperação recusada: o destino precisa estar vazio.");
  } finally { await client.end(); }
  const executable = path.join(process.env.PG_BIN || "", process.platform === "win32" ? "pg_restore.exe" : "pg_restore");
  const result = spawnSync(executable, ["--no-password", "--dbname", decodeURIComponent(dest.pathname.slice(1)), "--no-owner", "--no-acl", "--exit-on-error", "--single-transaction", path.resolve(file)], {
    env: { ...process.env, PGHOST: dest.hostname, PGPORT: dest.port || "5432", PGUSER: decodeURIComponent(dest.username), PGPASSWORD: decodeURIComponent(dest.password), PGSSLMODE: dest.searchParams.get("sslmode") || "prefer" }, encoding: "utf8", windowsHide: true, timeout: 120_000,
  });
  if (result.status !== 0) throw new Error(`Recuperação falhou (${result.error?.message || "pg_restore"}). O banco original foi preservado.`);
  console.log("Recuperação concluída em banco separado. Valide os dados antes de mudar a conexão da aplicação.");
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
