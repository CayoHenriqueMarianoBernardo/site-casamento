import { execSync } from "node:child_process";

/** Aplica as migrations no banco de TESTE. Recusa rodar contra qualquer banco cujo nome não indique teste. */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL!;
  const dbName = new URL(url).pathname.slice(1);
  if (!/test/i.test(dbName)) throw new Error(`Recusando rodar testes destrutivos no banco "${dbName}".`);
  execSync("npx prisma migrate deploy", { stdio: "inherit", env: { ...process.env, DATABASE_URL: url, DIRECT_DATABASE_URL: url } });
}
