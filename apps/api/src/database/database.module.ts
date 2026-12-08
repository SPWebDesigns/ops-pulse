import {
  Global,
  Inject,
  Logger,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { count } from 'drizzle-orm';
import { Pool } from 'pg';
import { fileURLToPath } from 'node:url';
import * as schema from './schema.js';
import { seedDatabase } from './seed.js';
import type { Env } from '../config/env.js';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export const DB = Symbol('DB');
export const InjectDb = () => Inject(DB);

const migrationsFolder = fileURLToPath(
  new URL('../../drizzle', import.meta.url),
);

interface Connection {
  db: Db;
  close: () => Promise<void>;
}

async function connect(env: Env): Promise<Connection> {
  if (env.DATABASE_URL) {
    const pool = new Pool({ connectionString: env.DATABASE_URL });
    const db = drizzlePg(pool, { schema });
    await migratePg(db, { migrationsFolder });
    return { db, close: () => pool.end() };
  }
  const client = new PGlite(env.PGLITE_DIR);
  const db = drizzlePglite(client, { schema });
  await migratePglite(db, { migrationsFolder });
  return { db, close: () => client.close() };
}

const CONNECTION = Symbol('CONNECTION');

@Global()
@Module({
  providers: [
    {
      provide: CONNECTION,
      inject: [ConfigService],
      useFactory: async (config: ConfigService<Env, true>) => {
        const env = {
          DATABASE_URL: config.get('DATABASE_URL', { infer: true }),
          PGLITE_DIR: config.get('PGLITE_DIR', { infer: true }),
          SEED: config.get('SEED', { infer: true }),
        } as Env;
        const connection = await connect(env);
        if (env.SEED) {
          const [{ value }] = await connection.db
            .select({ value: count() })
            .from(schema.users);
          if (value === 0) {
            await seedDatabase(connection.db);
            new Logger('Database').log('Seeded demo data');
          }
        }
        return connection;
      },
    },
    {
      provide: DB,
      inject: [CONNECTION],
      useFactory: (c: Connection) => c.db,
    },
  ],
  exports: [DB],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(CONNECTION) private readonly connection: Connection) {}

  async onApplicationShutdown() {
    await this.connection.close();
  }
}
