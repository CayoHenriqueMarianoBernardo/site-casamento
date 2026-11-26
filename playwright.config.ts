import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { assertTestDatabase } from "./tests/database-safety.mts";

const PORT = 3100;
const testDb = process.env.TEST_DATABASE_URL;
if (!testDb) throw new Error("Defina TEST_DATABASE_URL para rodar os testes E2E.");
assertTestDatabase(testDb, [process.env.DATABASE_URL, process.env.DIRECT_DATABASE_URL]);

export const E2E_ADMIN = { email: "e2e-admin@demo.local", password: "senha-e2e-segura-123" };

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    reducedMotion: "reduce",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /(responsive|accessibility)\.spec\.ts/ },
  ],
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: testDb,
      APP_ENV: "test",
      SESSION_SECRET: "e2e-".padEnd(48, "s"),
      DISABLE_RATE_LIMIT: "1",
      NEXT_DIST_DIR: ".next-e2e",
    },
  },
});
