import { defineConfig, devices } from '@playwright/test';
import { CLIENT_PORT, DIST, LAG_PORT, SERVER_PORT } from './tests/e2e/env.ts';

/**
 * Runs its own two game servers (one with 120 ms of simulated round trip) and its own copy of the
 * client, so a test run never depends on, or disturbs, what is already open. See tests/e2e/env.ts.
 *
 * Browser: `npx playwright install chromium` once, or CHROMIUM_PATH=/path/to/chrome.
 * Graphics: software rendering, which works everywhere and is the same everywhere. With a real
 * graphics card, `E2E_GPU=1` (or `--headed`) uses it and draws every frame. In software only the
 * pictures that are looked at get drawn (see tests/e2e/eyesShut.js; E2E_DRAW=1 draws them all).
 */
const gpu = process.env.E2E_GPU === '1' || process.argv.includes('--headed') || process.argv.includes('--ui');
const software = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

// Node itself, not npx: killing npx on a signal would leave the server behind, holding the port.
const gameServer = (port: string, env: Record<string, string> = {}) => ({
  command: 'node --import tsx packages/server/src/main.ts --ephemeral',
  url: `http://127.0.0.1:${port}/api/health`,
  // The crowd of m4-crowd comes from one address.
  env: { PORT: port, MAX_SOCKETS_PER_ADDRESS: '160', START_ZONE: 'sandbox', ...env },
  reuseExistingServer: false,
  timeout: 120_000,
});

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  // Every test needs a whole world and most of the machine: one at a time, and patience.
  workers: 1,
  fullyParallel: false,
  timeout: 240_000,
  expect: { timeout: 30_000 },
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://127.0.0.1:${CLIENT_PORT}`,
    viewport: { width: 1280, height: 720 },
    // The small headless shell has no way to the graphics card; the full browser has.
    ...(gpu && !process.env.CHROMIUM_PATH ? { channel: 'chromium' } : {}),
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: [...(gpu ? [] : software), '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    },
    screenshot: 'only-on-failure',
  },
  webServer: [
    gameServer(SERVER_PORT),
    gameServer(LAG_PORT, { SIM_LATENCY_MS: '120' }),
    {
      command: 'node tests/e2e/serve.mjs build serve',
      url: `http://127.0.0.1:${CLIENT_PORT}/`,
      env: { PORT: SERVER_PORT, LAG_PORT, CLIENT_PORT, E2E_DIST: DIST, E2E_DRAW: gpu ? '1' : process.env.E2E_DRAW ?? '' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
