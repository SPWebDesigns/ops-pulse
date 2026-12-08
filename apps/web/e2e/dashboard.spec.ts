import { expect, test } from './fixtures';

test('dashboard shows KPIs and charts, and reacts to the date range', async ({ loginAs }) => {
  const page = await loginAs('Manager');

  const kpis = page.getByTestId('kpi-value');
  await expect(kpis).toHaveCount(4);
  await expect(kpis.first()).toHaveText(/^\s*\$[\d,]+\s*$/);
  await expect(page.getByRole('img', { name: 'Daily revenue chart' })).toBeVisible();

  const revenue30 = await kpis.first().textContent();
  const overview7 = page.waitForResponse((r) => r.url().includes('/api/analytics/overview?days=7'));
  await page.getByRole('button', { name: '7d' }).click();
  await overview7;
  await expect(page.getByRole('button', { name: '7d' })).toHaveAttribute('aria-pressed', 'true');
  await expect(kpis.first()).not.toHaveText(revenue30!);
  await expect(page.getByText('vs previous 7d').first()).toBeVisible();
});
