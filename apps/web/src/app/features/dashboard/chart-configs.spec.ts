import { categoryChart, revenueChart, STATUS_COLORS, statusChart } from './chart-configs';

describe('chart configs', () => {
  it('maps revenue points to current and previous datasets', () => {
    const config = revenueChart([
      { date: '2026-12-01', revenue: 100, orders: 2, previousRevenue: 80 },
      { date: '2026-12-02', revenue: 150, orders: 3, previousRevenue: 90 },
    ]);
    expect(config.data.labels).toEqual(['Dec 1', 'Dec 2']);
    expect(config.data.datasets.map((d) => d.data)).toEqual([
      [100, 150],
      [80, 90],
    ]);
  });

  it('builds a doughnut per category', () => {
    const config = categoryChart([
      { category: 'Home', revenue: 10, units: 1 },
      { category: 'Books', revenue: 5, units: 1 },
    ]);
    expect(config.type).toBe('doughnut');
    expect(config.data.labels).toEqual(['Home', 'Books']);
  });

  it('colors status bars consistently and capitalizes labels', () => {
    const config = statusChart([
      { status: 'delivered', count: 10 },
      { status: 'refunded', count: 1 },
    ]);
    expect(config.data.labels).toEqual(['Delivered', 'Refunded']);
    expect(config.data.datasets[0].backgroundColor).toEqual([
      STATUS_COLORS['delivered'],
      STATUS_COLORS['refunded'],
    ]);
  });
});
