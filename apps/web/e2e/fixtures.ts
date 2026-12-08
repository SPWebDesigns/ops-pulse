import { expect, type Page, test as base } from '@playwright/test';

type Role = 'Admin' | 'Manager' | 'Viewer';

export const test = base.extend<{ loginAs: (role: Role) => Promise<Page> }>({
  loginAs: async ({ page }, use) => {
    await use(async (role) => {
      await page.goto('/login');
      await page.getByRole('button', { name: role, exact: true }).click();
      await page.getByRole('button', { name: 'Sign in' }).click();
      await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
      return page;
    });
  },
});

export { expect };
