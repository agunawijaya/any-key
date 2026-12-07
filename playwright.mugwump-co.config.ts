import { defineConfig, devices } from "@playwright/test";

/*
 * Mugwump & Co.'s own end-to-end tests, on a production build served on port
 * 3216 so they never touch the shared dev server or another game's server.
 * Build first: `npx next build`.
 */
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "mugwump-co.spec.ts",
  // Every test seeds its own storage, so they can run side by side.
  fullyParallel: true,
  timeout: 180_000,
  expect: { timeout: 15_000 },
  retries: 1,
  workers: 3,
  reporter: [["list"]],
  outputDir: "test-results/mugwump-co",
  use: {
    baseURL: "http://localhost:3216",
    viewport: { width: 1280, height: 720 },
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } }],
  webServer: {
    command: "npx next start -p 3216",
    url: "http://localhost:3216",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
