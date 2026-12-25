import {
  test as base,
  expect,
  type BrowserContext,
  type Page
} from '@playwright/test';
import { clearUnfinishedBookings } from './database';
import { HOST } from './env';
import { logIn } from './login';

export { expect };

const ALLOWED_HOSTS = ['localhost', HOST];

const blockOutsideRequests = (context: BrowserContext) =>
  context.route(
    (url) => !ALLOWED_HOSTS.includes(url.hostname),
    (route) => route.abort()
  );

export const test = base.extend<{
  /** Block any request that leaves the test stack. */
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
      await logIn(context, email);
      return context.newPage();
    });

    await Promise.all(contexts.map((context) => context.close()));
  }
});
