import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    testTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      PGLITE_DIR: 'memory://',
      JWT_SECRET: 'test-secret-that-is-long-enough-1234567890',
      SEED: 'true',
    },
  },
});
