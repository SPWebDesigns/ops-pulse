import { Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { OrdersService } from './orders.service.js';
import { Roles } from '../auth/auth.decorators.js';
import { orderStatus } from '../database/schema.js';
import { ApiZodBody, paginationSchema, ZBody, ZQuery } from '../common/zod.js';

const listSchema = paginationSchema.extend({
  status: z.enum(orderStatus.enumValues).optional(),
  q: z.string().trim().min(1).max(100).optional(),
});
const updateStatusSchema = z.object({ status: z.enum(orderStatus.enumValues) });

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @ApiQuery({ name: 'status', enum: orderStatus.enumValues, required: false })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  list(@ZQuery(listSchema) query: z.infer<typeof listSchema>) {
    return this.orders.list(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.orders.findOne(id);
  }

  @Patch(':id/status')
  @Roles('manager')
  @ApiZodBody(updateStatusSchema)
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @ZBody(updateStatusSchema) body: z.infer<typeof updateStatusSchema>,
  ) {
    return this.orders.updateStatus(id, body.status);
  }
}
