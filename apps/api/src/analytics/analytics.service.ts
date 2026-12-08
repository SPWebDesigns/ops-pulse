import { Injectable } from '@nestjs/common';
import { and, count, desc, gte, lt, notInArray, sql, sum } from 'drizzle-orm';
import { type Db, InjectDb } from '../database/database.module.js';
import { customers, orderItems, orders, products } from '../database/schema.js';

const DAY = 86_400_000;
/** Cancelled and refunded orders don't count toward revenue. */
const REVENUE_EXCLUDED = ['cancelled', 'refunded'] as const;

export interface Kpi {
  value: number;
  previous: number;
  /** Percentage change vs previous period; null when the previous value is 0. */
  delta: number | null;
}

export function kpi(value: number, previous: number): Kpi {
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    value: round(value),
    previous: round(previous),
    delta: previous === 0 ? null : round(((value - previous) / previous) * 100),
  };
}

export function periodBounds(days: number, now = new Date()) {
  // Align to end of the current UTC day so buckets are whole days.
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  const start = new Date(end.getTime() - days * DAY);
  const prevStart = new Date(start.getTime() - days * DAY);
  return { start, end, prevStart };
}

@Injectable()
export class AnalyticsService {
  constructor(@InjectDb() private readonly db: Db) {}

  private revenueWhere(from: Date, to: Date) {
    return and(
      gte(orders.createdAt, from),
      lt(orders.createdAt, to),
      notInArray(orders.status, [...REVENUE_EXCLUDED]),
    );
  }

  private async totals(from: Date, to: Date) {
    const [row] = await this.db
      .select({ revenue: sum(orders.total).mapWith(Number), orders: count() })
      .from(orders)
      .where(this.revenueWhere(from, to));
    const [cust] = await this.db
      .select({ value: count() })
      .from(customers)
      .where(and(gte(customers.createdAt, from), lt(customers.createdAt, to)));
    return {
      revenue: row.revenue ?? 0,
      orders: row.orders,
      customers: cust.value,
    };
  }

  async overview(days: number, now = new Date()) {
    const { start, end, prevStart } = periodBounds(days, now);
    const [cur, prev] = await Promise.all([
      this.totals(start, end),
      this.totals(prevStart, start),
    ]);
    const aov = (t: typeof cur) => (t.orders ? t.revenue / t.orders : 0);
    return {
      range: { from: start.toISOString(), to: end.toISOString(), days },
      revenue: kpi(cur.revenue, prev.revenue),
      orders: kpi(cur.orders, prev.orders),
      averageOrderValue: kpi(aov(cur), aov(prev)),
      newCustomers: kpi(cur.customers, prev.customers),
    };
  }

  /** Daily revenue for the period plus the previous period, aligned by day index. */
  async revenueSeries(days: number, now = new Date()) {
    const { start, end, prevStart } = periodBounds(days, now);
    const bucket = sql<string>`to_char(date_trunc('day', ${orders.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`;
    const rows = await this.db
      .select({
        day: bucket,
        revenue: sum(orders.total).mapWith(Number),
        orders: count(),
      })
      .from(orders)
      .where(this.revenueWhere(prevStart, end))
      .groupBy(bucket);

    const byDay = new Map(rows.map((r) => [r.day, r]));
    const key = (d: Date) => d.toISOString().slice(0, 10);
    return Array.from({ length: days }, (_, i) => {
      const day = new Date(start.getTime() + i * DAY);
      const prevDay = new Date(prevStart.getTime() + i * DAY);
      const cur = byDay.get(key(day));
      return {
        date: key(day),
        revenue: Math.round((cur?.revenue ?? 0) * 100) / 100,
        orders: cur?.orders ?? 0,
        previousRevenue:
          Math.round((byDay.get(key(prevDay))?.revenue ?? 0) * 100) / 100,
      };
    });
  }

  async salesByCategory(days: number, now = new Date()) {
    const { start, end } = periodBounds(days, now);
    const revenue =
      sql<number>`sum(${orderItems.quantity} * ${orderItems.unitPrice})`.mapWith(
        Number,
      );
    return this.db
      .select({
        category: products.category,
        revenue,
        units: sum(orderItems.quantity).mapWith(Number),
      })
      .from(orderItems)
      .innerJoin(orders, sql`${orders.id} = ${orderItems.orderId}`)
      .innerJoin(products, sql`${products.id} = ${orderItems.productId}`)
      .where(this.revenueWhere(start, end))
      .groupBy(products.category)
      .orderBy(desc(revenue));
  }

  async topProducts(days: number, limit = 5, now = new Date()) {
    const { start, end } = periodBounds(days, now);
    const revenue =
      sql<number>`sum(${orderItems.quantity} * ${orderItems.unitPrice})`.mapWith(
        Number,
      );
    return this.db
      .select({
        id: products.id,
        name: products.name,
        category: products.category,
        stock: products.stock,
        revenue,
        units: sum(orderItems.quantity).mapWith(Number),
      })
      .from(orderItems)
      .innerJoin(orders, sql`${orders.id} = ${orderItems.orderId}`)
      .innerJoin(products, sql`${products.id} = ${orderItems.productId}`)
      .where(this.revenueWhere(start, end))
      .groupBy(products.id)
      .orderBy(desc(revenue))
      .limit(limit);
  }

  async ordersByStatus(days: number, now = new Date()) {
    const { start, end } = periodBounds(days, now);
    return this.db
      .select({ status: orders.status, count: count() })
      .from(orders)
      .where(and(gte(orders.createdAt, start), lt(orders.createdAt, end)))
      .groupBy(orders.status)
      .orderBy(desc(count()));
  }
}
