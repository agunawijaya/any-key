import { defineConfig, devices } from "@playwright/test";

/*
 * The Great Remainder's own end-to-end tests, on a production build served
 * on port 3215 so they never touch the shared dev server or the main suite's
 * server. Build first: `npx next build`.
 */
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: /great-remainder(-acts|-calendar)?\.spec\.ts/,
  timeout: 120_000,
  expect: { timeout: 10_000 },
  retries: 1,
  workers: 3,
  reporter: [["list"]],
  outputDir: "test-results/great-remainder",
  use: {
    baseURL: "http://localhost:3215",
    viewport: { width: 1280, height: 720 },
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } }],
  webServer: {
    command: "npx next start -p 3215",
    url: "http://localhost:3215",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
