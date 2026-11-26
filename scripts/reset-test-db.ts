import "dotenv/config";
import { spawnSync } from "node:child_process";
import { assertTestDatabase } from "../tests/database-safety.mts";

assertTestDatabase(process.env.TEST_DATABASE_URL, [process.env.DATABASE_URL, process.env.DIRECT_DATABASE_URL]);
const result = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "reset", "--force"], {
  env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL, DIRECT_DATABASE_URL: process.env.TEST_DATABASE_URL },
  stdio: "inherit", windowsHide: true,
});
process.exitCode = result.status ?? 1;
