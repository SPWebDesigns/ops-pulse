import { fmt } from './format';

describe('fmt', () => {
  it('formats money', () => {
    expect(fmt.money(1234.5)).toBe('$1,235');
    expect(fmt.moneyPrecise(1234.5)).toBe('$1,234.50');
    expect(fmt.compactMoney(15300)).toBe('$15.3K');
  });

  it('formats deltas with sign and a true minus', () => {
    expect(fmt.delta(12.345)).toBe('+12.3%');
    expect(fmt.delta(-4)).toBe('−4.0%');
    expect(fmt.delta(0)).toBe('+0.0%');
    expect(fmt.delta(null)).toBe('—');
  });
});
