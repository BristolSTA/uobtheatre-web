import {
  test as base,
  expect,
  type BrowserContext,
  type Page
} from '@playwright/test';
import { PASSWORD } from './data';
import { clearUnfinishedBookings } from './database';
import { HOST } from './env';

export { expect };

/** Cloudflare is allowed because the login form may need its Turnstile widget. */
const ALLOWED_HOSTS = ['localhost', HOST, 'challenges.cloudflare.com'];

const blockOutsideRequests = (context: BrowserContext) =>
  context.route(
    (url) => !ALLOWED_HOSTS.includes(url.hostname),
    (route) => route.abort()
  );

export async function logIn(page: Page, email: string, password = PASSWORD) {
  if (!page.url().endsWith('/login')) await page.goto('/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Log In', exact: true }).click();
  // Wait for the site's own redirect, so that it can't interrupt the next step
  await expect(page).not.toHaveURL((url) => url.pathname === '/login');
  // Phone layouts hide the greeting, so check that it exists, not that it shows
  await expect(page.getByText('Hi, ')).toBeAttached();
}

export const test = base.extend<{
  /** Fail any request that leaves the test stack. */
  blockOutside: boolean;
  /** Opens a page that is already logged in as the given user. */
  pageFor: (email: string) => Promise<Page>;
}>({
  blockOutside: [false, { option: true }],

  context: async ({ context, blockOutside }, use) => {
    if (blockOutside) await blockOutsideRequests(context);
    await use(context);
  },

  pageFor: async ({ browser, blockOutside }, use) => {
    const contexts: BrowserContext[] = [];

    await use(async (email) => {
      await clearUnfinishedBookings(email);
      const context = await browser.newContext();
      contexts.push(context);
      if (blockOutside) await blockOutsideRequests(context);
      const page = await context.newPage();
      await logIn(page, email);
      return page;
    });

    await Promise.all(contexts.map((context) => context.close()));
  }
});
