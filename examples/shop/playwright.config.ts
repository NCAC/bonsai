/**
 * The journeys of the shop in Chromium, against the development server: server
 * rendering, hydration, then the application itself, at a desktop size and at
 * a phone size.
 */
import { defineConfig, devices } from "@playwright/test";

/** A port of its own, so that the tests do not reuse a development server by mistake. */
const port = Number(process.env["SHOP_PORT"] ?? 5199);

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: process.env["CI"] !== undefined,
  retries: process.env["CI"] === undefined ? 0 : 1,
  reporter: process.env["CI"] === undefined ? "list" : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure"
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } }
    },
    { name: "mobile", use: { ...devices["Pixel 7"] } }
  ],
  webServer: {
    command: "tsx shop.server.ts",
    url: `http://localhost:${port}`,
    env: { PORT: String(port) },
    reuseExistingServer: process.env["CI"] === undefined,
    timeout: 60_000
  }
});
