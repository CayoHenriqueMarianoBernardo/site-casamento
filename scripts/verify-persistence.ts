import "dotenv/config";
import { spawn, type ChildProcess } from "node:child_process";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { once } from "node:events";
import pg from "pg";

const connection = process.env.TEST_DATABASE_URL || "";
if (new URL(connection).hostname !== "localhost" || !/test/i.test(new URL(connection).pathname)) throw new Error("Local test database only.");
const port = 3101;
const origin = `http://localhost:${port}`;
const session = randomBytes(32).toString("base64url");
const tokenHash = createHash("sha256").update(session).digest("hex");
let server: ChildProcess | undefined;

async function start() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    env: { ...process.env, NODE_ENV: "production", APP_ENV: "test", DATABASE_URL: connection, SESSION_SECRET: "e2e-".padEnd(48, "s"), NEXT_DIST_DIR: ".next-e2e" },
    windowsHide: true, stdio: "ignore",
  });
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error("Production server exited before readiness.");
    try { const response = await fetch(origin); if (response.ok) return; } catch { /* wait for readiness */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error("Production server did not start.");
}
async function stop() {
  if (server && server.exitCode === null) { const exit = once(server, "exit"); server.kill(); await exit; }
  server = undefined;
}

async function main() {
  const client = new pg.Client({ connectionString: connection });
  await client.connect();
  try {
    const { rows: [admin] } = await client.query(`SELECT id FROM "AdminUser" LIMIT 1`);
    if (!admin) throw new Error("Run E2E fixtures first.");
    await client.query(`INSERT INTO "AdminSession" (id, "userId", "tokenHash", "expiresAt") VALUES ($1,$2,$3,$4)`, [`persist${Date.now()}`, admin.id, tokenHash, new Date(Date.now() + 3600_000).toISOString()]);
    const snapshot = async () => {
      const result: Record<string, unknown> = {};
      for (const table of ["Guest", "Rsvp", "Gift", "Reservation", "SiteContent", "Media", "TimelineEvent", "GalleryImage", "AdminUser", "AdminSession", "RateLimit"]) {
        result[table] = (await client.query(`SELECT md5(COALESCE(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text), '')) AS digest, count(*)::int AS count FROM "${table}" t`)).rows;
      }
      return result;
    };
    const before = await snapshot();
    for (let run = 1; run <= 2; run++) {
      await start();
      for (const route of ["/admin/convidados", "/admin/presentes", "/admin/reservas", "/admin/conteudo"]) {
        const response = await fetch(`${origin}${route}`, { headers: { cookie: `nd_admin=${session}` }, redirect: "manual" });
        if (!response.ok || !(await response.text()).includes("Nosso Dia")) throw new Error(`Persisted admin route failed: ${route}, HTTP ${response.status}, redirect ${response.headers.get("location") || "none"}`);
      }
      const { rows: [guest] } = await client.query(`SELECT id, "inviteNonce" FROM "Guest" WHERE "inviteHash" IS NOT NULL AND "revokedAt" IS NULL LIMIT 1`);
      if (!guest) throw new Error("Run E2E invitations first.");
      const invitation = createHmac("sha256", "e2e-".padEnd(48, "s")).update(`nosso-dia:invite:${guest.id}:${guest.inviteNonce}`).digest("base64url");
      if (!(await fetch(`${origin}/convite/${invitation}`)).ok) throw new Error("Invitation did not survive restart.");
      const { rows: [media] } = await client.query(`SELECT id, data FROM "Media" LIMIT 1`);
      if (!media) throw new Error("Run E2E upload first.");
      const image = await fetch(`${origin}/media/${media.id}`);
      if (!image.ok || !Buffer.from(await image.arrayBuffer()).equals(media.data)) throw new Error("Image did not survive restart.");
      if (JSON.stringify(before) !== JSON.stringify(await snapshot())) throw new Error("Data changed on restart.");
      await stop();
      console.log(`Production start ${run}: admin routes OK, all persisted table checksums unchanged.`);
    }
  } finally { await stop(); await client.end(); }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
