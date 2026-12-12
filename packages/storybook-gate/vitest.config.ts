import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // The render tests start Chromium (npx playwright install chromium, or set
    // PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to a Chromium you already have).
    testTimeout: 60_000,
    hookTimeout: 60_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // Runs in the browser through page.evaluate, where V8 coverage cannot see it; tests/render.test.ts checks it.
      exclude: ["src/focus.ts", "src/bin.ts"],
      reporter: ["text", "html", "lcov"],
      // The build fails below these. Raise them as coverage grows; lower them only with a reason in the PR.
      thresholds: {
        statements: 90,
        branches: 85,
        functions: 90,
        lines: 90,
      },
    },
  },
});
