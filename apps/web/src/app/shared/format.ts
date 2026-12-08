const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const currencyPrecise = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat('en-US');

export const fmt = {
  money: (n: number) => currency.format(n),
  moneyPrecise: (n: number) => currencyPrecise.format(n),
  compactMoney: (n: number) => `$${compact.format(n)}`,
  int: (n: number) => integer.format(n),
  /** "+12.3%" / "−4.0%" with a proper minus sign; em dash when unknown. */
  delta: (d: number | null) =>
    d === null ? '—' : `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}%`,
};
