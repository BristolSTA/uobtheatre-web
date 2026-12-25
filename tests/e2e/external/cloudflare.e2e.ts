import type { Page } from '@playwright/test';
import { PASSWORD, performances, users } from '../support/data';
import { linkFromEmail } from '../support/mail';
import { expect, test } from '../support/test';

// These cover every form that Cloudflare's Turnstile protects, or soon will.
// Other tests skip the login form by using `pageFor`.

async function submitLogin(page: Page, email: string, password: string) {
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Log In', exact: true }).click();
}

/** Registers a new account, and waits for its first activation email. */
async function register(page: Page) {
  const email = `signup-${crypto.randomUUID()}@example.com`;
  const password = 'Tr0ub4dor&3xyz';
  const since = new Date();

  await page.goto('/signup');
  await page.locator('#fullName').fill('Test Signup');
  await page.locator('#email').fill(email);
  await page.locator('input[type=password]').nth(0).fill(password);
  await page.locator('input[type=password]').nth(1).fill(password);
  await page.locator('#accept_terms').check();
  // The Turnstile widget fills this in when it is satisfied
  await expect(page.locator('[name="cf-turnstile-response"]')).not.toHaveValue(
    '',
    { timeout: 25_000 }
  );
  await page.getByRole('button', { name: 'Sign Up' }).last().click();
  await expect(page.getByText('Account Created')).toBeVisible();

  const activationPath = await linkFromEmail({
    to: email,
    since,
    pathPrefix: '/login/activate/'
  });
  return { email, password, activationPath };
}

test('logging in returns you to your page, survives a reload, and ends on logout', async ({
  page
}) => {
  const { slug, id } = performances.login;
  const bookingPath = `/production/${slug}/book/${id}`;

  await page.goto(bookingPath);
  await expect(page).toHaveURL((url) => url.pathname === '/login');

  await submitLogin(page, users.login, PASSWORD);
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

test('a new account works only once its email is confirmed', async ({
  page
}) => {
  const { email, password, activationPath } = await register(page);

  await page.goto('/login');
  await submitLogin(page, email, password);
  await expect(page.getByText('Please verify your account')).toBeVisible();

  await page.goto(activationPath);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await submitLogin(page, email, password);
  await expect(page.getByText('Hi, Test')).toBeVisible();
});

test('the activation email can be resent', async ({ page }) => {
  const { email, password } = await register(page);

  await page.goto('/login');
  await submitLogin(page, email, password);
  const since = new Date();
  await page.getByText('Resend Verification Email?').click();

  await page.goto(
    await linkFromEmail({ to: email, since, pathPrefix: '/login/activate/' })
  );
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await submitLogin(page, email, password);
  await expect(page.getByText('Hi, Test')).toBeVisible();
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
  await submitLogin(page, users.forgetful, PASSWORD);
  await expect(
    page.getByText('Please, enter valid credentials.')
  ).toBeVisible();
  await submitLogin(page, users.forgetful, newPassword);
  await expect(page.getByText('Hi, Olivia')).toBeVisible();
});
