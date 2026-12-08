import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import type { Page, Product } from '../../core/models';
import { AuthStore } from '../../core/auth.store';
import { toParams } from '../../core/query-params';
import { debounced } from '../../shared/debounced';
import { fmt } from '../../shared/format';
import { PageHeader } from '../../shared/page-header';
import { Pagination } from '../../shared/pagination';

export const LOW_STOCK = 15;

@Component({
  selector: 'app-products-page',
  imports: [PageHeader, Pagination],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './products.page.html',
})
export class ProductsPage {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  protected readonly fmt = fmt;
  protected readonly lowStockThreshold = LOW_STOCK;

  protected readonly search = signal('');
  protected readonly category = signal('');
  protected readonly lowStock = signal(false);
  protected readonly page = signal(1);
  protected readonly pageSize = 12;
  private readonly query = debounced(this.search);

  protected readonly categories = httpResource<string[]>(() => '/api/products/categories');
  protected readonly products = httpResource<Page<Product>>(() => ({
    url: '/api/products',
    params: toParams({
      q: this.query().trim(),
      category: this.category(),
      lowStock: this.lowStock(),
      page: this.page(),
      pageSize: this.pageSize,
    }),
  }));

  protected readonly canEdit = computed(() => this.auth.hasRole('manager'));
  protected readonly editing = signal<{ id: string; stock: number } | null>(null);
  protected readonly saveError = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.query();
      this.category();
      this.lowStock();
      this.page.set(1);
    });
  }

  protected startEdit(p: Product) {
    this.saveError.set(null);
    this.editing.set({ id: p.id, stock: p.stock });
  }

  protected async save() {
    const edit = this.editing();
    if (!edit) return;
    if (!Number.isInteger(edit.stock) || edit.stock < 0) {
      this.saveError.set('Stock must be a whole number ≥ 0');
      return;
    }
    try {
      const updated = await firstValueFrom(
        this.http.patch<Product>(`/api/products/${edit.id}`, { stock: edit.stock }),
      );
      // Optimistic local update avoids a full refetch for a single cell.
      this.products.update(
        (page) =>
          page && { ...page, items: page.items.map((p) => (p.id === updated.id ? updated : p)) },
      );
      this.editing.set(null);
    } catch {
      this.saveError.set('Could not save. Try again.');
    }
  }
}
