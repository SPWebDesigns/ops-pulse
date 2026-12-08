import { TestBed } from '@angular/core/testing';
import { KpiCard } from './kpi-card';
import { fmt } from '../../shared/format';

describe('KpiCard', () => {
  function render(kpi?: { value: number; previous: number; delta: number | null }) {
    const fixture = TestBed.createComponent(KpiCard);
    fixture.componentRef.setInput('label', 'Revenue');
    fixture.componentRef.setInput('days', 30);
    fixture.componentRef.setInput('format', fmt.money);
    if (kpi) fixture.componentRef.setInput('kpi', kpi);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows a skeleton while loading', () => {
    const el = render();
    expect(el.querySelector('.animate-pulse')).not.toBeNull();
    expect(el.querySelector('[data-testid="kpi-value"]')).toBeNull();
  });

  it('renders the formatted value and a positive trend', () => {
    const el = render({ value: 25000, previous: 20000, delta: 25 });
    expect(el.querySelector('[data-testid="kpi-value"]')?.textContent?.trim()).toBe('$25,000');
    expect(el.textContent).toContain('+25.0%');
    expect(el.textContent).toContain('vs previous 30d');
    expect(el.innerHTML).toContain('text-emerald-700');
  });

  it('renders a negative trend in red', () => {
    const el = render({ value: 80, previous: 100, delta: -20 });
    expect(el.textContent).toContain('−20.0%');
    expect(el.innerHTML).toContain('text-rose-700');
  });
});
