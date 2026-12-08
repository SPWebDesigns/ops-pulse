import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import type { OrderDetail, OrderStatus, OrderSummary, Page } from '../../core/models';
import { AuthStore } from '../../core/auth.store';
import { toParams } from '../../core/query-params';
import { debounced } from '../../shared/debounced';
import { fmt } from '../../shared/format';
import { PageHeader } from '../../shared/page-header';
import { Pagination } from '../../shared/pagination';
import { StatusBadge } from '../../shared/status-badge';

const STATUSES: OrderStatus[] = [
  'pending',
  'paid',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];
const ACTION_LABELS: Record<OrderStatus, string> = {
  pending: 'Mark pending',
  paid: 'Mark as paid',
  shipped: 'Mark as shipped',
  delivered: 'Mark as delivered',
  cancelled: 'Cancel order',
  refunded: 'Refund',
};

@Component({
  selector: 'app-orders-page',
  imports: [DatePipe, PageHeader, Pagination, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orders.page.html',
})
export class OrdersPage {
  private readonly http = inject(HttpClient);
  protected readonly auth = inject(AuthStore);
  protected readonly fmt = fmt;
  protected readonly statuses = STATUSES;
  protected readonly actionLabels = ACTION_LABELS;

  protected readonly status = signal<OrderStatus | ''>('');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly pageSize = 15;
  private readonly query = debounced(this.search);

  protected readonly orders = httpResource<Page<OrderSummary>>(() => ({
    url: '/api/orders',
    params: toParams({
      status: this.status(),
      q: this.query().trim(),
      page: this.page(),
      pageSize: this.pageSize,
    }),
  }));

  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = httpResource<OrderDetail>(() => {
    const id = this.selectedId();
    return id ? `/api/orders/${id}` : undefined;
  });
  protected readonly updating = signal(false);
  protected readonly updateError = signal<string | null>(null);
  protected readonly canEdit = computed(() => this.auth.hasRole('manager'));

  constructor() {
    // Any filter change goes back to the first page.
    effect(() => {
      this.status();
      this.query();
      this.page.set(1);
    });
  }

  protected async transition(order: OrderDetail, next: OrderStatus) {
    this.updating.set(true);
    this.updateError.set(null);
    try {
      await firstValueFrom(this.http.patch(`/api/orders/${order.id}/status`, { status: next }));
      this.selected.reload();
      this.orders.reload();
    } catch {
      this.updateError.set('Could not update the order. It may have changed — refresh and retry.');
    } finally {
      this.updating.set(false);
    }
  }
}
