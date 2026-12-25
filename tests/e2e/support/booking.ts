import type { Page } from '@playwright/test';
import type { Performance } from './data';

/** Starts a booking and goes to the ticket selection page. */
export async function openTickets(page: Page, { slug, id }: Performance) {
  await page.goto(`/production/${slug}/book/${id}`);
  await page.getByRole('button', { name: 'Continue Booking' }).click();
  await page.waitForURL((url) => url.pathname.endsWith('/tickets'));
}

/** Adds tickets of the first type in the performance's section. */
export async function addTickets(
  page: Page,
  { section }: Performance,
  count: number
) {
  await page.getByText(section).first().click();
  const add = page.getByRole('button', { name: '+', exact: true }).first();
  for (let i = 0; i < count; i++) await add.click();
}

/** Goes from the ticket selection page to the payment page. */
export async function continueToPayment(page: Page) {
  await page.getByRole('button', { name: 'Next' }).click();
  await page.waitForURL((url) => url.pathname.endsWith('/accessibility'));
  await page.getByRole('button', { name: 'Next' }).click();
  await page.waitForURL((url) => url.pathname.endsWith('/overview'));
  await page.getByRole('button', { name: 'Proceed to payment' }).click();
  await page.waitForURL((url) => url.pathname.endsWith('/pay'));
}
