import { defineConfig, devices } from "@playwright/test";

/*
 * Flipwire's own end-to-end tests, on a production build served on port 3218
 * so they never touch the shared dev server or another game's server. Build
 * first: `npx next build`.
 */
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "flipwire.spec.ts",
  // Every test seeds its own storage, so they can run side by side.
  fullyParallel: true,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  retries: 1,
  workers: 3,
  reporter: [["list"]],
  outputDir: "test-results/flipwire",
  use: {
    baseURL: "http://localhost:3218",
    viewport: { width: 1280, height: 720 },
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } }],
  webServer: {
    command: "npx next start -p 3218",
    url: "http://localhost:3218",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
