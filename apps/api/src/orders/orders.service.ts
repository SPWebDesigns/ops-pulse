import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { type Db, InjectDb } from '../database/database.module.js';
import {
  customers,
  orderItems,
  orders,
  products,
  type OrderStatus,
} from '../database/schema.js';
import type { Page } from '../common/zod.js';
import { canTransition, ORDER_TRANSITIONS } from './order-status.js';

export interface OrderQuery {
  page: number;
  pageSize: number;
  status?: OrderStatus;
  q?: string;
}

@Injectable()
export class OrdersService {
  constructor(@InjectDb() private readonly db: Db) {}

  async list({ page, pageSize, status, q }: OrderQuery) {
    const filters: SQL[] = [];
    if (status) filters.push(eq(orders.status, status));
    if (q) {
      const term = `%${q}%`;
      filters.push(
        or(
          ilike(customers.name, term),
          ilike(customers.email, term),
          sql`${orders.number}::text like ${term}`,
        )!,
      );
    }
    const where = filters.length ? and(...filters) : undefined;

    const [items, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: orders.id,
          number: orders.number,
          status: orders.status,
          total: orders.total,
          createdAt: orders.createdAt,
          customer: {
            id: customers.id,
            name: customers.name,
            email: customers.email,
          },
        })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(where)
        .orderBy(desc(orders.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db
        .select({ total: count() })
        .from(orders)
        .innerJoin(customers, eq(customers.id, orders.customerId))
        .where(where),
    ]);
    return { items, total, page, pageSize } satisfies Page<unknown>;
  }

  async findOne(id: string) {
    const [order] = await this.db
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        total: orders.total,
        createdAt: orders.createdAt,
        customer: {
          id: customers.id,
          name: customers.name,
          email: customers.email,
          country: customers.country,
        },
      })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .where(eq(orders.id, id));
    if (!order) throw new NotFoundException('Order not found');

    const items = await this.db
      .select({
        id: orderItems.id,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPrice,
        product: { id: products.id, name: products.name, sku: products.sku },
      })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(eq(orderItems.orderId, id));

    return {
      ...order,
      items,
      allowedTransitions: ORDER_TRANSITIONS[order.status],
    };
  }

  async updateStatus(id: string, next: OrderStatus) {
    return this.db.transaction(async (tx) => {
      const [order] = await tx
        .select({ status: orders.status })
        .from(orders)
        .where(eq(orders.id, id))
        .for('update');
      if (!order) throw new NotFoundException('Order not found');
      if (!canTransition(order.status, next)) {
        throw new ConflictException(
          `Cannot move order from "${order.status}" to "${next}"`,
        );
      }
      const [updated] = await tx
        .update(orders)
        .set({ status: next })
        .where(eq(orders.id, id))
        .returning();
      return updated;
    });
  }
}
