import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  expect: { timeout: 45_000 },
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "off",
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : [
        {
          command: "npm run start",
          url: "http://127.0.0.1:3000",
          reuseExistingServer: true,
          timeout: 120_000,
        },
        {
          command:
            "NEXT_DIST_DIR=.next-mock NEXT_PUBLIC_KAIROS_MOCK=1 npm run build && NEXT_DIST_DIR=.next-mock NEXT_PUBLIC_KAIROS_MOCK=1 npx next start -p 3001",
          url: "http://127.0.0.1:3001",
          reuseExistingServer: !process.env.CI,
          timeout: 240_000,
        },
        {
          command: "npm run start -- --port 3100",
          url: "http://127.0.0.1:3100",
          reuseExistingServer: true,
          timeout: 120_000,
          env: { ...process.env, NEXT_PUBLIC_KAIROS_MOCK: "1" },
        },
      ],
  projects: [
    {
      name: "bureau",
      testIgnore: /publication\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1920, height: 1080 } },
    },
    {
      name: "mobile",
      testIgnore: /publication\.spec\.ts/,
      use: { ...devices["Pixel 5"], viewport: { width: 390, height: 844 } },
    },
    {
      name: "publication",
      testMatch: /publication\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, baseURL: "http://127.0.0.1:3001" },
    },
    {
      name: "exemples",
      testMatch: /carte-absente\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        baseURL: "http://127.0.0.1:3100",
      },
    },
  ],
});
