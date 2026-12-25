import { addTickets } from '../support/booking';
import { performances, users } from '../support/data';
import { linkFromEmail } from '../support/mail';
import { expect, test } from '../support/test';

test('a cash sale is emailed to the customer and can be checked in', async ({
  pageFor
}) => {
  const page = await pageFor(users.admin);
  const boxOffice = `/box-office/${performances.boxOffice.id}`;
  const customer = `walk-up-${Date.now()}@example.com`;
  const since = new Date();

  await page.goto(`${boxOffice}/sell`);
  await addTickets(page, performances.boxOffice, 1);
  await page.getByRole('button', { name: 'Proceed to Payment' }).click();
  await page.locator('#email').fill(customer);
  await page.getByRole('button', { name: 'Pay with Cash' }).click();
  await page
    .getByRole('button', { name: /Click Here When Payment Processed/ })
    .click();
  await expect(page).toHaveURL((url) => url.pathname === boxOffice);

  const ticketsPath = await linkFromEmail({
    to: customer,
    since,
    pathPrefix: '/user/booking/'
  });
  const reference = ticketsPath.split('/')[3]!;
  await expect(page.getByText(reference)).toBeVisible();
  await page.getByRole('button', { name: 'Check In Remaining 1' }).click();
  await expect(page.getByText('1 Checked In', { exact: true })).toBeVisible();
});
