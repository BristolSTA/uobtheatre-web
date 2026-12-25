import { linkFromEmail } from '../support/mail';
import { expect, logIn, test } from '../support/test';

test('a new account works only once its email is confirmed', async ({
  page
}) => {
  const email = `signup-${Date.now()}@example.com`;
  const password = 'Tr0ub4dor&3xyz';
  const since = new Date();

  await page.goto('/signup');
  await page.locator('#fullName').fill('Test Signup');
  await page.locator('#email').fill(email);
  await page.locator('input[type=password]').nth(0).fill(password);
  await page.locator('input[type=password]').nth(1).fill(password);
  await page.locator('#accept_terms').check();
  // Cloudflare's Turnstile widget fills this in when it is satisfied
  await expect(page.locator('[name="cf-turnstile-response"]')).not.toHaveValue(
    '',
    { timeout: 25_000 }
  );
  await page.getByRole('button', { name: 'Sign Up' }).last().click();
  await expect(page.getByText('Account Created')).toBeVisible();

  await page.goto('/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Log In', exact: true }).click();
  await expect(
    page.getByText(/has not been verified yet|Please verify your account/)
  ).toBeVisible();

  await page.goto(
    await linkFromEmail({ to: email, since, pathPrefix: '/login/activate/' })
  );
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await logIn(page, email, password);
});
