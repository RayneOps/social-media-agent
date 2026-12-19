import { defineConfig, devices } from "@playwright/test";

// Runs against an already-running stack (docker compose up, or make api-dev + make web-dev).
export default defineConfig({
  testDir: "./specs",
  timeout: 60_000,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:3200",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
