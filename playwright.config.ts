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
  workers: ci ? 2 : undefined,
  timeout: 60_000,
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
      name: 'reachable',
      testDir: './tests/e2e/external',
      testMatch: 'reachable.setup.ts'
    },
    {
      name: 'external',
      testDir: './tests/e2e/external',
      dependencies: ['reachable'],
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  webServer: {
    command: 'yarn e2e:serve',
    url: SITE_URL,
    timeout: 240_000,
    // A server left running would be serving an old build
    reuseExistingServer: false,
    env: {
      API_BASE: API_URL,
      API_BASE_INTERNAL: API_URL,
      SQUARE_APP_ID: sandboxAppId(process.env.SQUARE_APP_ID),
      SQUARE_LOC_ID: process.env.SQUARE_LOC_ID ?? ''
    }
  }
});
