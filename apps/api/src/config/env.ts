import { z } from 'zod';

/**
 * Environment is validated once at boot. A misconfigured deploy fails fast
 * instead of surfacing as a 500 on the first request.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  /** Postgres connection string. When omitted, an embedded PGlite database is used. */
  DATABASE_URL: z.url().optional(),
  /** Directory for PGlite data. `memory://` keeps everything in RAM (tests). */
  PGLITE_DIR: z.string().default('memory://'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_TTL: z.string().default('15m'),
  CORS_ORIGIN: z.string().default('http://localhost:4200'),
  /** Login attempts per IP per minute. */
  LOGIN_RATE_LIMIT: z.coerce.number().int().positive().default(10),
  SEED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}
