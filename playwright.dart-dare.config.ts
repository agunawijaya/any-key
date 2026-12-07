import { defineConfig, devices } from "@playwright/test";

/*
 * Dart Dare's own end-to-end tests, on a production build served on port 3214
 * so they never touch the shared dev server or the main suite's server.
 * The booth is Canvas 2D; Chromium gets the GPU through ANGLE where there is
 * one. Build first: `npx next build`.
 */
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "dart-dare.spec.ts",
  timeout: 150_000,
  expect: { timeout: 10_000 },
  retries: 1,
  workers: 3,
  reporter: [["list"]],
  outputDir: "test-results/dart-dare-e2e",
  use: {
    baseURL: "http://localhost:3214",
    viewport: { width: 1280, height: 720 },
    trace: "retain-on-failure",
    launchOptions: { args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } }],
  webServer: {
    command: "npx next start -p 3214",
    url: "http://localhost:3214",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
