import { ChangeDetectionStrategy, Component, effect, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import type { Customer, Page } from '../../core/models';
import { toParams } from '../../core/query-params';
import { debounced } from '../../shared/debounced';
import { fmt } from '../../shared/format';
import { PageHeader } from '../../shared/page-header';
import { Pagination } from '../../shared/pagination';

@Component({
  selector: 'app-customers-page',
  imports: [DatePipe, PageHeader, Pagination],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Customers" subtitle="Ranked by lifetime value" />
    <div class="card overflow-hidden">
      <div class="border-b border-slate-200 p-4 dark:border-white/10">
        <input
          class="input max-w-xs"
          type="search"
          placeholder="Search name or email"
          aria-label="Search customers"
          [value]="search()"
          (input)="search.set($any($event.target).value)"
        />
      </div>
      <div class="overflow-x-auto">
        <table class="table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Country</th>
              <th>Since</th>
              <th class="text-right">Orders</th>
              <th class="text-right">Lifetime value</th>
            </tr>
          </thead>
          <tbody>
            @for (c of customers.value()?.items; track c.id) {
              <tr>
                <td>
                  <p class="font-medium text-slate-900 dark:text-white">{{ c.name }}</p>
                  <p class="text-xs text-slate-500">{{ c.email }}</p>
                </td>
                <td>{{ c.country }}</td>
                <td class="text-slate-500">{{ c.createdAt | date: 'MMM y' }}</td>
                <td class="tabular text-right">{{ c.orders }}</td>
                <td class="tabular text-right font-medium">
                  {{ fmt.moneyPrecise(c.lifetimeValue) }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination
        [(page)]="page"
        [pageSize]="pageSize"
        [total]="customers.value()?.total ?? 0"
      />
    </div>
  `,
})
export class CustomersPage {
  protected readonly fmt = fmt;
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly pageSize = 15;
  private readonly query = debounced(this.search);

  protected readonly customers = httpResource<Page<Customer>>(() => ({
    url: '/api/customers',
    params: toParams({ q: this.query().trim(), page: this.page(), pageSize: this.pageSize }),
  }));

  constructor() {
    effect(() => {
      this.query();
      this.page.set(1);
    });
  }
}
