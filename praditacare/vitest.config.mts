import { defineConfig } from "vitest/config";

// Unit test untuk logika murni di packages/shared dan apps/api (tanpa database), plus tests/ untuk aturan arsitektur.
export default defineConfig({
  test: {
    include: ["packages/*/src/**/*.test.ts", "apps/api/src/**/*.test.ts", "tests/**/*.test.ts"],
    environment: "node",
    reporters: ["verbose"]
  }
});
