import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mb-6 flex flex-wrap items-end justify-between gap-4' },
  template: `
    <div>
      <h1 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
        {{ title() }}
      </h1>
      @if (subtitle()) {
        <p class="mt-1 text-sm text-slate-500">{{ subtitle() }}</p>
      }
    </div>
    <ng-content />
  `,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
}
