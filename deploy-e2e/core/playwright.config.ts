import { defineConfig, devices } from '@playwright/test';
import { siteConfig } from './site.config';

/**
 * The kit's three-engine project graph (see reference/engine-matrix.md):
 *
 *  - chromium       — desktop Chrome, the functional baseline.
 *  - mobile         — Pixel 5 device descriptor (real mobile UA + viewport +
 *                     touch + DPR), so the site's mobile CSS system actually
 *                     engages instead of being emulated by a resized window.
 *  - mobile-safari  — iPhone 13 on REAL WebKit. Most consumer mobile traffic
 *                     is iOS, and several mobile-critical behaviors (the 16px
 *                     input anti-zoom above all) are Mobile Safari behaviors
 *                     that Chromium-only runs can proxy but never truly
 *                     exercise. This is the run that catches WebKit-family
 *                     layout/rendering divergences.
 *
 * Auth (owned mode): when E2E_TEST_AUTH=1, a `setup` project signs in each
 * persona once and persists storageState, and the browser projects start
 * authenticated. Without the flag the project graph is unchanged and protected
 * specs keep skipping honestly — the suite still runs against a real session.
 */
const E2E_TEST_AUTH = process.env.E2E_TEST_AUTH === '1';

const STANDARD_STATE = 'playwright/.auth/standard.json';

const authedUse = E2E_TEST_AUTH ? { storageState: STANDARD_STATE } : {};
const authedDeps = E2E_TEST_AUTH ? { dependencies: ['setup'] } : {};

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1, // serial by default — safe against real APIs; raise if the target tolerates it
  reporter: process.env.CI ? [['github'], ['html']] : 'html',
  use: {
    baseURL: process.env.TEST_BASE_URL || siteConfig.baseURL,
    trace: 'on-first-retry',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  timeout: 120_000,

  projects: [
    ...(E2E_TEST_AUTH ? [{ name: 'setup', testMatch: /auth\.setup\.ts$/ }] : []),
    {
      name: 'chromium',
      testIgnore: ['**/mobile/**', '**/auth.setup.ts'],
      use: { ...devices['Desktop Chrome'], ...authedUse },
      ...authedDeps,
    },
    {
      name: 'mobile',
      testMatch: '**/mobile/**/*.spec.ts',
      use: { ...devices['Pixel 5'], ...authedUse },
      ...authedDeps,
    },
    {
      name: 'mobile-safari',
      testMatch: '**/mobile/**/*.spec.ts',
      use: { ...devices['iPhone 13'], ...authedUse },
      ...authedDeps,
    },
  ],

  // Boot the dev server only when not pointed at a running deployment.
  webServer:
    process.env.TEST_BASE_URL || !siteConfig.devServer
      ? undefined
      : {
          command: siteConfig.devServer.command,
          url: siteConfig.devServer.url,
          reuseExistingServer: true,
          timeout: 120_000,
        },
});
