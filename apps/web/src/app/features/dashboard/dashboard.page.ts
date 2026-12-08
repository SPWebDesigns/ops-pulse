import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import type {
  CategorySales,
  Overview,
  RangeDays,
  RevenuePoint,
  StatusCount,
  TopProduct,
} from '../../core/models';
import { ChartComponent } from '../../shared/chart';
import { PageHeader } from '../../shared/page-header';
import { fmt } from '../../shared/format';
import { KpiCard } from './kpi-card';
import { categoryChart, revenueChart, statusChart } from './chart-configs';

@Component({
  selector: 'app-dashboard-page',
  imports: [ChartComponent, KpiCard, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
})
export class DashboardPage {
  protected readonly ranges: RangeDays[] = [7, 30, 90];
  protected readonly days = signal<RangeDays>(30);
  protected readonly fmt = fmt;

  // Each resource re-fetches automatically when `days` changes; in-flight
  // requests for a stale range are cancelled by httpResource.
  private readonly q = computed(() => ({ params: { days: this.days() } }));
  protected readonly overview = httpResource<Overview>(() => ({
    url: '/api/analytics/overview',
    ...this.q(),
  }));
  protected readonly revenue = httpResource<RevenuePoint[]>(() => ({
    url: '/api/analytics/revenue',
    ...this.q(),
  }));
  protected readonly categories = httpResource<CategorySales[]>(() => ({
    url: '/api/analytics/categories',
    ...this.q(),
  }));
  protected readonly statuses = httpResource<StatusCount[]>(() => ({
    url: '/api/analytics/order-status',
    ...this.q(),
  }));
  protected readonly topProducts = httpResource<TopProduct[]>(() => ({
    url: '/api/analytics/top-products',
    ...this.q(),
  }));

  protected readonly revenueConfig = computed(() => revenueChart(this.revenue.value() ?? []));
  protected readonly categoryConfig = computed(() => categoryChart(this.categories.value() ?? []));
  protected readonly statusConfig = computed(() => statusChart(this.statuses.value() ?? []));
  protected readonly maxProductRevenue = computed(() =>
    Math.max(1, ...(this.topProducts.value() ?? []).map((p) => p.revenue)),
  );
  protected readonly hasError = computed(() =>
    [this.overview, this.revenue, this.categories, this.statuses, this.topProducts].some((r) =>
      r.error(),
    ),
  );
}
