import { expect, test } from './fixtures';

test.describe('orders', () => {
  test('filters by status', async ({ loginAs }) => {
    const page = await loginAs('Viewer');
    await page.getByRole('link', { name: 'Orders' }).click();
    await page.getByLabel('Filter by status').selectOption('refunded');
    const rows = page.getByTestId('order-row');
    await expect(rows.first()).toBeVisible();
    for (const text of await rows.allTextContents())
      expect(text.toLowerCase()).toContain('refunded');
  });

  test('viewers cannot change order status', async ({ loginAs }) => {
    const page = await loginAs('Viewer');
    await page.getByRole('link', { name: 'Orders' }).click();
    await page.getByLabel('Filter by status').selectOption('pending');
    await page.getByTestId('order-row').first().click();
    const drawer = page.getByRole('dialog', { name: 'Order details' });
    await expect(drawer.getByText('Your role is read-only')).toBeVisible();
    await expect(drawer.getByRole('button', { name: 'Mark as paid' })).toHaveCount(0);
  });

  test('managers move an order through fulfilment', async ({ loginAs }) => {
    const page = await loginAs('Manager');
    await page.getByRole('link', { name: 'Orders' }).click();
    await page.getByLabel('Filter by status').selectOption('pending');
    await page.getByTestId('order-row').first().click();

    const drawer = page.getByRole('dialog', { name: 'Order details' });
    await drawer.getByRole('button', { name: 'Mark as paid' }).click();
    await expect(drawer.getByText('paid', { exact: true })).toBeVisible();
    await drawer.getByRole('button', { name: 'Mark as shipped' }).click();
    await expect(drawer.getByText('shipped', { exact: true })).toBeVisible();
    await expect(drawer.getByRole('button', { name: 'Mark as delivered' })).toBeVisible();
  });
});
