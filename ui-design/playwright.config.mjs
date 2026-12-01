import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e", reporter: [["list"], ["json", { outputFile: "test-results.json" }]],
  use: { baseURL: "http://127.0.0.1:5181" },
  webServer: { command: "node serve.mjs", url: "http://127.0.0.1:5181", reuseExistingServer: true },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "edge", use: { browserName: "chromium", channel: "msedge" } },
  ],
});
