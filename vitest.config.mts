import "dotenv/config";
import path from "node:path";
import { defineConfig } from "vitest/config";
import { assertTestDatabase } from "./tests/database-safety.mts";

const testDb = process.env.TEST_DATABASE_URL;
if (!testDb) throw new Error("Defina TEST_DATABASE_URL para rodar os testes de integração.");
assertTestDatabase(testDb, [process.env.DATABASE_URL, process.env.DIRECT_DATABASE_URL]);

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "tests/integration/server-only-stub.ts"),
    },
  },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: ["tests/integration/global-setup.ts"],
    env: { DATABASE_URL: testDb, SESSION_SECRET: "x".repeat(40), APP_ENV: "test", DISABLE_RATE_LIMIT: "" },
    fileParallelism: false,
    testTimeout: 30000,
  },
});
