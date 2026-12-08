import { expect, test } from './fixtures';

test('navigation works from the mobile menu', async ({ loginAs }) => {
  const page = await loginAs('Admin');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'Customers' }).click();
  await expect(page.getByRole('heading', { name: 'Customers' })).toBeVisible();
});
