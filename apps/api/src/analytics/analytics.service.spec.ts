import { kpi, periodBounds } from './analytics.service.js';

describe('kpi()', () => {
  it('computes percentage change', () => {
    expect(kpi(120, 100)).toEqual({ value: 120, previous: 100, delta: 20 });
    expect(kpi(75, 100).delta).toBe(-25);
  });

  it('returns null delta when there is no baseline', () => {
    expect(kpi(10, 0).delta).toBeNull();
  });

  it('rounds to two decimals', () => {
    expect(kpi(10.005, 3)).toEqual({ value: 10.01, previous: 3, delta: 233.5 });
  });
});

describe('periodBounds()', () => {
  it('builds whole-day UTC windows ending tomorrow at 00:00', () => {
    const { start, end, prevStart } = periodBounds(
      7,
      new Date('2026-12-08T15:30:00Z'),
    );
    expect(end.toISOString()).toBe('2026-12-09T00:00:00.000Z');
    expect(start.toISOString()).toBe('2026-12-02T00:00:00.000Z');
    expect(prevStart.toISOString()).toBe('2026-11-25T00:00:00.000Z');
  });
});
