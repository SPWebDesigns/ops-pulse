import { Controller, Get, Injectable } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { type Db, InjectDb } from '../database/database.module.js';
import { customers, orders } from '../database/schema.js';
import { paginationSchema, ZQuery } from '../common/zod.js';

const listSchema = paginationSchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
});
type ListQuery = z.infer<typeof listSchema>;

@Injectable()
export class CustomersService {
  constructor(@InjectDb() private readonly db: Db) {}

  async list({ page, pageSize, q }: ListQuery) {
    const where = q
      ? or(ilike(customers.name, `%${q}%`), ilike(customers.email, `%${q}%`))
      : undefined;
    const lifetimeValue =
      sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} not in ('cancelled','refunded')), 0)`.mapWith(
        Number,
      );

    const [items, [{ total }]] = await Promise.all([
      this.db
        .select({
          id: customers.id,
          name: customers.name,
          email: customers.email,
          country: customers.country,
          createdAt: customers.createdAt,
          orders: count(orders.id),
          lifetimeValue,
        })
        .from(customers)
        .leftJoin(orders, eq(orders.customerId, customers.id))
        .where(where)
        .groupBy(customers.id)
        .orderBy(desc(lifetimeValue))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db.select({ total: count() }).from(customers).where(where),
    ]);
    return { items, total, page, pageSize };
  }
}

@ApiTags('customers')
@ApiBearerAuth()
@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false })
  list(@ZQuery(listSchema) query: ListQuery) {
    return this.customers.list(query);
  }
}
