import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';
import { API_URL, SITE_URL, sandboxAppId } from './tests/e2e/support/env';

const ci = !!process.env.CI;

export default defineConfig<{ blockOutside: boolean }>({
  testDir: './tests/e2e',
  testMatch: '**/*.e2e.ts',
  globalSetup: './tests/e2e/support/global-setup.ts',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: 2, // More can overload the test API
  timeout: 60 * 1000, // Per test
  expect: { timeout: 10_000 },
  reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: SITE_URL,
    trace: 'retain-on-failure'
  },
  projects: [
    {
      name: 'core',
      testDir: './tests/e2e/core',
      use: { ...devices['Desktop Chrome'], blockOutside: true }
    },
    {
      name: 'cloudflare-reachable',
      testMatch: 'external/reachable.setup.ts',
      grep: /Cloudflare/
    },
    {
      name: 'cloudflare',
      testMatch: 'external/cloudflare.e2e.ts',
      dependencies: ['cloudflare-reachable'],
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'square-reachable',
      testMatch: 'external/reachable.setup.ts',
      grep: /Square/
    },
    {
      name: 'square',
      testMatch: 'external/square.e2e.ts',
      dependencies: ['square-reachable'],
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  webServer: {
    command: 'yarn e2e:serve',
    url: SITE_URL,
    timeout: 4 * 60 * 1000,
    reuseExistingServer: false,
    env: {
      API_BASE: API_URL,
      API_BASE_INTERNAL: API_URL,
      SQUARE_APP_ID: sandboxAppId(process.env.SQUARE_APP_ID),
      SQUARE_LOC_ID: process.env.SQUARE_LOC_ID ?? ''
    }
  }
});
