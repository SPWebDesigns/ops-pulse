import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-between px-4 py-3 text-sm text-slate-500">
      <span class="tabular">
        @if (total() > 0) {
          {{ from() }}–{{ to() }} of {{ total() }}
        } @else {
          No results
        }
      </span>
      <div class="flex gap-1">
        <button class="btn-ghost" [disabled]="page() <= 1" (click)="page.set(page() - 1)">
          Previous
        </button>
        <button class="btn-ghost" [disabled]="page() >= pages()" (click)="page.set(page() + 1)">
          Next
        </button>
      </div>
    </div>
  `,
})
export class Pagination {
  readonly page = model.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();

  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly from = computed(() => (this.page() - 1) * this.pageSize() + 1);
  protected readonly to = computed(() => Math.min(this.total(), this.page() * this.pageSize()));
}
