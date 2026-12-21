import { defineConfig, devices } from '@playwright/test';

/**
 * Runs its own two game servers (one with 120 ms of simulated round trip) and its own Vite, so a
 * test run never depends on, or disturbs, what is already open. Ports can be moved with env vars.
 */
const SERVER_PORT = process.env.E2E_SERVER_PORT ?? '8787';
const LAG_PORT = process.env.E2E_LAG_PORT ?? '8788';
const CLIENT_PORT = process.env.E2E_CLIENT_PORT ?? '5173';

const gameServer = (port: string, env: Record<string, string> = {}) => ({
  command: 'npx tsx packages/server/src/main.ts --ephemeral',
  url: `http://127.0.0.1:${port}/api/health`,
  env: { PORT: port, ...env },
  reuseExistingServer: false,
  timeout: 60_000,
});

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  // Software rendering on two shared cores: one world at a time, and patience.
  workers: 1,
  fullyParallel: false,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://127.0.0.1:${CLIENT_PORT}`,
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    },
    screenshot: 'only-on-failure',
  },
  webServer: [
    gameServer(SERVER_PORT),
    gameServer(LAG_PORT, { SIM_LATENCY_MS: '120' }),
    {
      command: 'npx vite',
      cwd: 'packages/client',
      url: `http://127.0.0.1:${CLIENT_PORT}/`,
      // Every closed page resets a proxied socket, and Vite prints a stack for each.
      stderr: process.env.E2E_VERBOSE ? 'pipe' : 'ignore',
      env: { PORT: SERVER_PORT, LAG_PORT, CLIENT_PORT, CLIENT_NO_HMR: '1', VITE_CACHE_DIR: 'node_modules/.vite-e2e' },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
