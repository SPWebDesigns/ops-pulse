import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Kpi } from '../../core/models';
import { fmt } from '../../shared/format';

@Component({
  selector: 'app-kpi-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card block p-5' },
  template: `
    <p class="text-sm text-slate-500">{{ label() }}</p>
    @if (kpi(); as k) {
      <p
        class="tabular mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white"
        data-testid="kpi-value"
      >
        {{ format()(k.value) }}
      </p>
      <p class="mt-1 flex items-center gap-1.5 text-xs">
        <span class="tabular rounded-md px-1.5 py-0.5 font-medium" [class]="trendClass()">{{
          delta()
        }}</span>
        <span class="text-slate-400">vs previous {{ days() }}d</span>
      </p>
    } @else {
      <div class="mt-3 h-7 w-28 animate-pulse rounded bg-slate-200 dark:bg-white/10"></div>
      <div class="mt-2 h-4 w-36 animate-pulse rounded bg-slate-100 dark:bg-white/5"></div>
    }
  `,
})
export class KpiCard {
  readonly label = input.required<string>();
  readonly kpi = input<Kpi>();
  readonly days = input.required<number>();
  readonly format = input<(n: number) => string>(fmt.int);

  protected readonly delta = computed(() => fmt.delta(this.kpi()?.delta ?? null));
  protected readonly trendClass = computed(() => {
    const d = this.kpi()?.delta;
    if (d == null || d === 0)
      return 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300';
    return d > 0
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300'
      : 'bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300';
  });
}
