import { defineConfig, devices } from "@playwright/test";

/*
 * Hold the Hill's own end-to-end tests, on a production build served on port
 * 3222 so they never touch the shared dev server or the main suite's server.
 * Build first: `npx next build`. To run them against a server that is
 * already up (the shared dev server, say), set HTH_E2E_URL to its address.
 */
const url = process.env.HTH_E2E_URL ?? "http://localhost:3222";

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "hold-the-hill.spec.ts",
  // Every test seeds its own storage, so they can run side by side.
  fullyParallel: true,
  timeout: 180_000,
  expect: { timeout: 20_000 },
  retries: 1,
  workers: 3,
  reporter: [["list"]],
  outputDir: "test-results/hold-the-hill",
  use: {
    baseURL: url,
    viewport: { width: 1280, height: 720 },
    trace: "retain-on-failure",
    launchOptions: { args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } }],
  webServer: process.env.HTH_E2E_URL
    ? undefined
    : {
        command: "npx next start -p 3222",
        url,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
