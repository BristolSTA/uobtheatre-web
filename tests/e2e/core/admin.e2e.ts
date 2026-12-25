import { users } from '../support/data';
import { expect, test } from '../support/test';

test('a new draft production is visible to admins only', async ({
  page,
  pageFor
}) => {
  const admin = await pageFor(users.admin);
  const name = `Draft Show ${Date.now()}`;
  const slug = name.toLowerCase().replaceAll(' ', '-');

  await admin.goto('/administration/productions/create');
  await admin.getByPlaceholder('e.g. My Show').fill(name);
  // The form's labels aren't linked to their inputs, so find the input beside one
  await admin
    .locator('div:has(> label)', { hasText: 'Contact Email Address' })
    .locator('input')
    .first()
    .fill('draft@example.com');
  await admin
    .locator('[contenteditable=true]')
    .first()
    .fill('A show made by a test.');
  await admin
    .locator('select')
    .filter({ hasText: 'Select a society' })
    .selectOption({ index: 1 });
  await admin.getByRole('button', { name: 'Create Draft' }).click();
  await expect(admin).toHaveURL(
    (url) => url.pathname === `/administration/productions/${slug}`
  );

  await admin.goto('/administration/productions');
  await admin.getByPlaceholder('Search by name').fill(name);
  await expect(
    admin.getByRole('row', { name: new RegExp(`Draft.*${name}`) })
  ).toBeVisible();

  await page.goto(`/production/${slug}`);
  await expect(page.getByText('This production does not exist')).toBeVisible();
});

for (const path of ['/administration', '/box-office']) {
  test(`an ordinary user can't open ${path}`, async ({ pageFor }) => {
    const page = await pageFor(users.ordinary);
    await page.goto(path);
    await expect(page).toHaveURL((url) => url.pathname === '/');
    await expect(page.getByText('Hi, Logan')).toBeVisible();
  });
}
