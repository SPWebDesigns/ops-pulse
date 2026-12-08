import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema.js';
import { hashPassword } from '../auth/password.js';

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** Deterministic PRNG so demo data (and screenshots) are reproducible. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATALOG: Record<string, string[]> = {
  Electronics: [
    'Wireless Earbuds Pro',
    'USB-C Hub 8-in-1',
    'Mechanical Keyboard',
    '4K Webcam',
    'Noise Cancelling Headphones',
    'Portable SSD 1TB',
    'Smart Watch S3',
  ],
  Home: [
    'Ceramic Pour-Over Set',
    'Linen Throw Blanket',
    'Smart LED Bulb (4-pack)',
    'Air Purifier Mini',
    'Cast Iron Skillet',
    'Bamboo Desk Organizer',
  ],
  Apparel: [
    'Merino Crew Sweater',
    'Trail Running Shoes',
    'Waterproof Shell Jacket',
    'Organic Cotton Tee',
    'Everyday Backpack 22L',
  ],
  Fitness: [
    'Adjustable Dumbbells',
    'Yoga Mat Pro',
    'Resistance Band Set',
    'Smart Jump Rope',
  ],
  Books: [
    'Designing Data Systems',
    'The Pragmatic Engineer',
    'Clean Architecture Notes',
  ],
};

const FIRST = [
  'Lucía',
  'Mateo',
  'Sofía',
  'Benjamín',
  'Valentina',
  'Thiago',
  'Emma',
  'Liam',
  'Olivia',
  'Noah',
  'Mía',
  'Lucas',
  'Ava',
  'Martín',
  'Camila',
  'Joaquín',
];
const LAST = [
  'García',
  'Smith',
  'Fernández',
  'Johnson',
  'López',
  'Martínez',
  'Brown',
  'Rossi',
  'Silva',
  'Müller',
  'Pérez',
  'Gómez',
];
const COUNTRIES = ['AR', 'US', 'ES', 'MX', 'BR', 'CL', 'UY', 'DE', 'CO'];

const DAY = 86_400_000;

export const DEMO_USERS = [
  { email: 'admin@opspulse.dev', name: 'Ada Admin', role: 'admin' as const },
  {
    email: 'manager@opspulse.dev',
    name: 'Max Manager',
    role: 'manager' as const,
  },
  {
    email: 'viewer@opspulse.dev',
    name: 'Vera Viewer',
    role: 'viewer' as const,
  },
];
export const DEMO_PASSWORD = 'OpsPulse!2026';

export async function seedDatabase(db: Db, now = new Date()) {
  const rand = mulberry32(2026);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const between = (min: number, max: number) =>
    Math.floor(rand() * (max - min + 1)) + min;

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  await db
    .insert(schema.users)
    .values(DEMO_USERS.map((u) => ({ ...u, passwordHash })));

  const productRows = await db
    .insert(schema.products)
    .values(
      Object.entries(CATALOG).flatMap(([category, names], ci) =>
        names.map((name, i) => ({
          sku: `${category.slice(0, 3).toUpperCase()}-${String(ci * 100 + i + 1).padStart(4, '0')}`,
          name,
          category,
          price: Math.round((between(12, 320) + rand()) * 100) / 100,
          stock: between(0, 240),
        })),
      ),
    )
    .returning();

  const customerRows = await db
    .insert(schema.customers)
    .values(
      Array.from({ length: 240 }, (_, i) => {
        const first = pick(FIRST);
        const last = pick(LAST);
        return {
          name: `${first} ${last}`,
          email: `${first}.${last}.${i}@example.com`
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, ''),
          country: pick(COUNTRIES),
          createdAt: new Date(now.getTime() - between(0, 365) * DAY),
        };
      }),
    )
    .returning();

  // ~180 days of orders with a gentle upward trend and weekly seasonality.
  const orderValues: (typeof schema.orders.$inferInsert)[] = [];
  const itemValues: Omit<typeof schema.orderItems.$inferInsert, 'orderId'>[][] =
    [];
  let number = 10_000;
  for (let d = 179; d >= 0; d--) {
    const day = new Date(now.getTime() - d * DAY);
    const weekend = [0, 6].includes(day.getUTCDay());
    const trend = 1 + (179 - d) / 240;
    const ordersToday = Math.round((between(4, 9) + (weekend ? 3 : 0)) * trend);
    for (let o = 0; o < ordersToday; o++) {
      const lines = Array.from({ length: between(1, 3) }, () => {
        const p = pick(productRows);
        return { productId: p.id, quantity: between(1, 3), unitPrice: p.price };
      });
      const total = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
      const r = rand();
      const status: schema.OrderStatus =
        d < 3 && r < 0.5
          ? 'pending'
          : r < 0.04
            ? 'cancelled'
            : r < 0.07
              ? 'refunded'
              : d < 7
                ? r < 0.6
                  ? 'paid'
                  : 'shipped'
                : 'delivered';
      orderValues.push({
        number: ++number,
        customerId: pick(customerRows).id,
        status,
        total: Math.round(total * 100) / 100,
        createdAt: new Date(day.getTime() - between(0, 86_000) * 1000),
      });
      itemValues.push(lines);
    }
  }

  const CHUNK = 500;
  for (let i = 0; i < orderValues.length; i += CHUNK) {
    const inserted = await db
      .insert(schema.orders)
      .values(orderValues.slice(i, i + CHUNK))
      .returning({ id: schema.orders.id });
    await db
      .insert(schema.orderItems)
      .values(
        inserted.flatMap((o, j) =>
          itemValues[i + j].map((line) => ({ ...line, orderId: o.id })),
        ),
      );
  }
}
