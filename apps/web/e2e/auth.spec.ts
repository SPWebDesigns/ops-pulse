import { expect, test } from './fixtures';

test.describe('authentication', () => {
  test('redirects anonymous users to login', async ({ page }) => {
    await page.goto('/orders');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('shows an error for wrong credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('email').fill('admin@opspulse.dev');
    await page.getByTestId('password').fill('wrong-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
  });

  test('signs in and out', async ({ loginAs }) => {
    const page = await loginAs('Viewer');
    await expect(page.getByTestId('role')).toHaveText('viewer');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
