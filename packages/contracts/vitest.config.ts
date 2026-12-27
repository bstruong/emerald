import { defineConfig } from "vitest/config";

export default defineConfig({
  ssr: { resolve: { conditions: ["development", "node", "development|production"] } },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
