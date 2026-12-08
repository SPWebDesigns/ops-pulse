import { expect, test } from './fixtures';

test('admins can restock a low-stock product', async ({ loginAs }) => {
  const page = await loginAs('Admin');
  await page.getByRole('link', { name: 'Products' }).click();
  const filtered = page.waitForResponse((r) => r.url().includes('lowStock=true') && r.ok());
  await page.getByLabel('Low stock only').check();
  await filtered;

  const lowRow = page.getByRole('row').filter({ hasText: 'Low' }).first();
  const name = (await lowRow.getByRole('cell').first().textContent())!.trim();
  const row = page.getByRole('row').filter({ has: page.getByRole('cell', { name, exact: true }) });
  await row.getByRole('button', { name: `Edit stock for ${name}` }).click();
  // Exact role match: the "Edit stock for …" button also mentions stock.
  const input = row.getByRole('spinbutton', { name: 'Stock', exact: true });
  await expect(input).toBeVisible();
  await input.fill('120');
  const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.ok());
  await row.getByRole('button', { name: 'Save' }).click();
  await saved;

  await expect(row).toContainText('120');
  await expect(row.getByText('Low', { exact: true })).toHaveCount(0);
});
