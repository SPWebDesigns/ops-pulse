import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { DEMO_PASSWORD } from '../src/database/seed.js';

describe('OpsPulse API (e2e)', () => {
  let app: INestApplication<App>;
  const tokens: Record<string, string> = {};

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = setupApp(moduleRef.createNestApplication()) as INestApplication<App>;
    await app.init();

    for (const role of ['admin', 'manager', 'viewer']) {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: `${role}@opspulse.dev`, password: DEMO_PASSWORD })
        .expect(200);
      tokens[role] = res.body.accessToken;
    }
  }, 60_000);

  afterAll(() => app?.close());

  const get = (path: string, role = 'viewer') =>
    request(app.getHttpServer())
      .get(path)
      .set('Authorization', `Bearer ${tokens[role]}`);

  describe('auth', () => {
    it('rejects wrong credentials with a generic message', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'admin@opspulse.dev', password: 'wrong-password' })
        .expect(401);
      expect(res.body.message).toBe('Invalid credentials');
    });

    it('validates the login payload', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'not-an-email' })
        .expect(400);
      expect(res.body.issues.map((i: { path: string }) => i.path)).toEqual(
        expect.arrayContaining(['email', 'password']),
      );
    });

    it('protects routes by default', () =>
      request(app.getHttpServer()).get('/api/orders').expect(401));

    it('returns the current user', async () => {
      const res = await get('/api/auth/me', 'manager').expect(200);
      expect(res.body).toMatchObject({
        email: 'manager@opspulse.dev',
        role: 'manager',
      });
    });

    it('keeps /health public', () =>
      request(app.getHttpServer()).get('/api/health').expect(200));
  });

  describe('analytics', () => {
    it('returns KPIs with deltas vs previous period', async () => {
      const res = await get('/api/analytics/overview?days=30').expect(200);
      expect(res.body.range.days).toBe(30);
      for (const k of [
        'revenue',
        'orders',
        'averageOrderValue',
        'newCustomers',
      ]) {
        expect(res.body[k]).toEqual({
          value: expect.any(Number),
          previous: expect.any(Number),
          delta: expect.toSatisfy(
            (d: unknown) => d === null || typeof d === 'number',
          ),
        });
      }
      expect(res.body.revenue.value).toBeGreaterThan(0);
    });

    it('returns one revenue point per day', async () => {
      const res = await get('/api/analytics/revenue?days=7').expect(200);
      expect(res.body).toHaveLength(7);
      expect(res.body[0]).toEqual({
        date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        revenue: expect.any(Number),
        orders: expect.any(Number),
        previousRevenue: expect.any(Number),
      });
    });

    it('rejects unsupported ranges', () =>
      get('/api/analytics/overview?days=12').expect(400));

    it('breaks down revenue by category, sorted desc', async () => {
      const res = await get('/api/analytics/categories?days=90').expect(200);
      const revenues = res.body.map((r: { revenue: number }) => r.revenue);
      expect(revenues).toEqual([...revenues].sort((a, b) => b - a));
    });
  });

  describe('orders', () => {
    it('paginates and filters by status', async () => {
      const res = await get('/api/orders?status=delivered&pageSize=5').expect(
        200,
      );
      expect(res.body.items).toHaveLength(5);
      expect(res.body.total).toBeGreaterThan(5);
      expect(
        res.body.items.every(
          (o: { status: string }) => o.status === 'delivered',
        ),
      ).toBe(true);
    });

    it('enforces roles and the status state machine', async () => {
      const list = await get('/api/orders?status=pending&pageSize=1').expect(
        200,
      );
      const id = list.body.items[0].id;

      await request(app.getHttpServer())
        .patch(`/api/orders/${id}/status`)
        .set('Authorization', `Bearer ${tokens.viewer}`)
        .send({ status: 'paid' })
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/api/orders/${id}/status`)
        .set('Authorization', `Bearer ${tokens.manager}`)
        .send({ status: 'delivered' })
        .expect(409);

      await request(app.getHttpServer())
        .patch(`/api/orders/${id}/status`)
        .set('Authorization', `Bearer ${tokens.manager}`)
        .send({ status: 'paid' })
        .expect(200);

      const detail = await get(`/api/orders/${id}`).expect(200);
      expect(detail.body.status).toBe('paid');
      expect(detail.body.allowedTransitions).toEqual(['shipped', 'refunded']);
      expect(detail.body.items.length).toBeGreaterThan(0);
    });
  });

  describe('products', () => {
    it('filters low-stock products', async () => {
      const res = await get('/api/products?lowStock=true&pageSize=100').expect(
        200,
      );
      expect(
        res.body.items.every((p: { stock: number }) => p.stock <= 15),
      ).toBe(true);
    });

    it('lets admins update stock', async () => {
      const list = await get('/api/products?pageSize=1').expect(200);
      const res = await request(app.getHttpServer())
        .patch(`/api/products/${list.body.items[0].id}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({ stock: 42 })
        .expect(200);
      expect(res.body.stock).toBe(42);
    });
  });

  it('lists customers ordered by lifetime value', async () => {
    const res = await get('/api/customers?pageSize=10').expect(200);
    const ltv = res.body.items.map(
      (c: { lifetimeValue: number }) => c.lifetimeValue,
    );
    expect(ltv).toEqual([...ltv].sort((a, b) => b - a));
  });
});
