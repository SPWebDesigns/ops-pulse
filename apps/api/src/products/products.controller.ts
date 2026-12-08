import { Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ProductsService } from './products.service.js';
import { Roles } from '../auth/auth.decorators.js';
import { ApiZodBody, paginationSchema, ZBody, ZQuery } from '../common/zod.js';

const listSchema = paginationSchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
  category: z.string().trim().min(1).optional(),
  lowStock: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

const updateSchema = z
  .object({
    price: z.number().positive().max(100_000).multipleOf(0.01),
    stock: z.number().int().min(0).max(1_000_000),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

@ApiTags('products')
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'lowStock', required: false, type: Boolean })
  list(@ZQuery(listSchema) query: z.infer<typeof listSchema>) {
    return this.products.list(query);
  }

  @Get('categories')
  categories() {
    return this.products.categories();
  }

  @Patch(':id')
  @Roles('manager')
  @ApiZodBody(updateSchema)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @ZBody(updateSchema) body: z.infer<typeof updateSchema>,
  ) {
    return this.products.update(id, body);
  }
}
