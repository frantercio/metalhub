import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve("./src"),
      "@/db": resolve("./src/db/index.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.{test,spec}.ts"],
    exclude: ["node_modules", ".next", "public", "drizzle"],
    setupFiles: ["./src/test/setup.ts"],
  },
});
