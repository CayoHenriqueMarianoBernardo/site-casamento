import "dotenv/config";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const url = process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL;
if (!url) throw new Error("Configure DIRECT_DATABASE_URL ou DATABASE_URL.");
const source = new URL(url);
if (source.hostname.includes("-pooler")) throw new Error("Use conexão direta para backup.");
const file = path.resolve(process.argv[2] || `backups/nosso-dia-${new Date().toISOString().replace(/[:.]/g, "-")}.dump`);
mkdirSync(path.dirname(file), { recursive: true });
const executable = path.join(process.env.PG_BIN || "", process.platform === "win32" ? "pg_dump.exe" : "pg_dump");
const result = spawnSync(executable, ["--no-password", "--format=custom", "--no-owner", "--no-acl", "--file", file], {
  env: { ...process.env, PGDATABASE: decodeURIComponent(source.pathname.slice(1)), PGHOST: source.hostname, PGPORT: source.port || "5432", PGUSER: decodeURIComponent(source.username), PGPASSWORD: decodeURIComponent(source.password), PGSSLMODE: source.searchParams.get("sslmode") || "prefer" }, encoding: "utf8", windowsHide: true, timeout: 120_000,
});
if (result.status !== 0) throw new Error(`Backup falhou. Confira a instalação do PostgreSQL e a conexão (${result.error?.message || "pg_dump"}).`);
console.log(`Backup criado: ${file}`);
