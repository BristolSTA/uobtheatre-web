import { PASSWORD, performances, users } from '../support/data';
import { linkFromEmail } from '../support/mail';
import { expect, logIn, test } from '../support/test';

test('logging in returns you to your page, survives a reload, and ends on logout', async ({
  page
}) => {
  const { slug, id } = performances.login;
  const bookingPath = `/production/${slug}/book/${id}`;

  await page.goto(bookingPath);
  await expect(page).toHaveURL((url) => url.pathname === '/login');

  await page.locator('#email').fill(users.login);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log In', exact: true }).click();
  await expect(page).toHaveURL(
    (url) => url.pathname === `${bookingPath}/warnings`
  );
  await expect(page.getByText('Hi, Liam')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Hi, Liam')).toBeVisible();

  await page.getByText('Hi, Liam').click();
  await page.getByText('Log Out').click();
  await expect(page.getByText('Hello. Sign in')).toBeVisible();
  await page.goto('/user');
  await expect(page).toHaveURL((url) => url.pathname === '/login');
});

test('a password can be reset by email', async ({ page }) => {
  const newPassword = `Curtain-call-${Date.now()}`;
  const since = new Date();
  await page.goto('/login/forgot');
  await page.locator('#email').fill(users.forgetful);
  await page.getByRole('button', { name: 'Request Reset' }).click();

  await page.goto(
    await linkFromEmail({
      to: users.forgetful,
      since,
      pathPrefix: '/login/forgot/'
    })
  );
  await page.locator('input[type=password]').nth(0).fill(newPassword);
  await page.locator('input[type=password]').nth(1).fill(newPassword);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/login');

  // The old password stops working, and the new one works
  await page.locator('#email').fill(users.forgetful);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log In', exact: true }).click();
  await expect(
    page.getByText('Please, enter valid credentials.')
  ).toBeVisible();

  await logIn(page, users.forgetful, newPassword);
});
