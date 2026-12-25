import type { Page } from '@playwright/test';
import { addTickets, continueToPayment, openTickets } from '../support/booking';
import { performances, users } from '../support/data';
import { hasSquareKeys } from '../support/env';
import { linkFromEmail } from '../support/mail';
import { expect, test } from '../support/test';

test.skip(
  !hasSquareKeys,
  'Set the Square sandbox details in .env to run the card tests.'
);

// Square's sandbox declines this card when its security code is 911
const ACCEPTED = '111';
const DECLINED = '911';

async function payWithCard(page: Page, cvv: string) {
  const form = page.frameLocator('#card-container iframe').first();
  const values = {
    '#cardNumber': '4111111111111111',
    '#expirationDate': '1235',
    '#cvv': cvv,
    '#postalCode': '94103'
  };
  await form.locator('#cardNumber').waitFor({ timeout: 20_000 });
  await expect(page.getByText('Confirming your booking')).toBeHidden();
  for (const [selector, value] of Object.entries(values)) {
    const field = form.locator(selector);
    // The site's pop-up can take focus back just after it closes, so check that
    // each value went in. Square adds spaces and a slash as it is typed.
    await expect(async () => {
      await field.click({ timeout: 5_000 });
      await field.press('ControlOrMeta+A');
      await field.pressSequentially(value);
      expect((await field.inputValue()).replace(/\D/g, '')).toBe(value);
    }).toPass({ timeout: 20_000 });
  }
  await page.getByRole('button', { name: /^Pay £/ }).click();
}

const expectBookingPage = (page: Page) =>
  expect(page).toHaveURL((url) => url.pathname.startsWith('/user/booking/'), {
    timeout: 20_000
  });

test('paying by card confirms the booking and emails the tickets', async ({
  pageFor
}) => {
  const page = await pageFor(users.cardPayer);
  await openTickets(page, performances.cardPaid);
  await addTickets(page, performances.cardPaid, 1);
  await continueToPayment(page);

  const since = new Date();
  await payWithCard(page, ACCEPTED);
  await expectBookingPage(page);
  await expect(
    page.getByRole('heading', { name: 'View Tickets' })
  ).toBeVisible();

  const reference = new URL(page.url()).pathname.split('/')[3]!;
  const emailed = await linkFromEmail({
    to: users.cardPayer,
    since,
    pathPrefix: '/user/booking/'
  });
  expect(emailed.split('/')[3]).toBe(reference);
});

test('a declined card can be corrected and the booking still paid for', async ({
  pageFor
}) => {
  const page = await pageFor(users.cardDeclined);
  await openTickets(page, performances.cardDeclined);
  await addTickets(page, performances.cardDeclined, 1);
  await continueToPayment(page);

  await payWithCard(page, DECLINED);
  await expect(
    page.getByText(
      'Your card details appear to be incorrect. Please check your details and try again.'
    )
  ).toBeVisible({ timeout: 20_000 });
  await expect(page).toHaveURL((url) => url.pathname.endsWith('/pay'));

  await payWithCard(page, ACCEPTED);
  await expectBookingPage(page);
});
