import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { API_PORT, API_URL, WEB_PORT, WEB_URL } from "./e2e/environment";

const apiRoot = path.resolve(__dirname, "../api");
// Prefer the documented virtual environment; CI installs into its own Python.
const venvPython =
  process.platform === "win32"
    ? ".venv\\Scripts\\python.exe"
    : ".venv/bin/python";
const python = existsSync(path.join(apiRoot, venvPython)) ? venvPython : "python";

const nextEnvFile = path.join(__dirname, "next-env.d.ts");
if (!process.env.E2E_ORIGINAL_NEXT_ENV && existsSync(nextEnvFile)) {
  // An interrupted run can leave the E2E build directory in the file.
  process.env.E2E_ORIGINAL_NEXT_ENV = readFileSync(nextEnvFile, "utf8").replaceAll(
    "./.next-e2e/",
    "./.next/",
  );
}

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "line",
  use: {
    baseURL: WEB_URL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // Never reuse a running server: it could be using development data.
  webServer: [
    {
      name: "API",
      command: `${python} -m scripts.e2e_server --port ${API_PORT} --web-origin ${WEB_URL}`,
      cwd: apiRoot,
      url: `${API_URL}/api/v1/health`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      name: "Web",
      command: `npm run dev -- --port ${WEB_PORT}`,
      cwd: __dirname,
      env: {
        WORKSI_E2E: "1",
        API_BASE_URL: API_URL,
        NEXT_PUBLIC_API_BASE_URL: API_URL,
      },
      url: `${WEB_URL}/login`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
