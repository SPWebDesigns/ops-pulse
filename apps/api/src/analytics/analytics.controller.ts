import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AnalyticsService } from './analytics.service.js';
import { ZQuery } from '../common/zod.js';

const rangeSchema = z.object({
  days: z.coerce
    .number()
    .refine((d) => [7, 30, 90].includes(d), 'days must be 7, 30 or 90')
    .default(30),
});
type Range = z.infer<typeof rangeSchema>;

@ApiTags('analytics')
@ApiBearerAuth()
@ApiQuery({ name: 'days', enum: [7, 30, 90], required: false })
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  overview(@ZQuery(rangeSchema) { days }: Range) {
    return this.analytics.overview(days);
  }

  @Get('revenue')
  revenue(@ZQuery(rangeSchema) { days }: Range) {
    return this.analytics.revenueSeries(days);
  }

  @Get('categories')
  categories(@ZQuery(rangeSchema) { days }: Range) {
    return this.analytics.salesByCategory(days);
  }

  @Get('top-products')
  topProducts(@ZQuery(rangeSchema) { days }: Range) {
    return this.analytics.topProducts(days);
  }

  @Get('order-status')
  orderStatus(@ZQuery(rangeSchema) { days }: Range) {
    return this.analytics.ordersByStatus(days);
  }
}
