import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, count, eq, ilike, lte, or, type SQL } from 'drizzle-orm';
import { type Db, InjectDb } from '../database/database.module.js';
import { products } from '../database/schema.js';

export const LOW_STOCK_THRESHOLD = 15;

export interface ProductQuery {
  page: number;
  pageSize: number;
  q?: string;
  category?: string;
  lowStock?: boolean;
}

@Injectable()
export class ProductsService {
  constructor(@InjectDb() private readonly db: Db) {}

  async list({ page, pageSize, q, category, lowStock }: ProductQuery) {
    const filters: SQL[] = [];
    if (q)
      filters.push(
        or(ilike(products.name, `%${q}%`), ilike(products.sku, `%${q}%`))!,
      );
    if (category) filters.push(eq(products.category, category));
    if (lowStock) filters.push(lte(products.stock, LOW_STOCK_THRESHOLD));
    const where = filters.length ? and(...filters) : undefined;

    const [items, [{ total }]] = await Promise.all([
      this.db
        .select()
        .from(products)
        .where(where)
        .orderBy(asc(products.name))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db.select({ total: count() }).from(products).where(where),
    ]);
    return { items, total, page, pageSize };
  }

  async categories() {
    const rows = await this.db
      .selectDistinct({ category: products.category })
      .from(products)
      .orderBy(asc(products.category));
    return rows.map((r) => r.category);
  }

  async update(id: string, patch: { price?: number; stock?: number }) {
    const [updated] = await this.db
      .update(products)
      .set(patch)
      .where(eq(products.id, id))
      .returning();
    if (!updated) throw new NotFoundException('Product not found');
    return updated;
  }
}
