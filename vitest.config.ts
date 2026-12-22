import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/test/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    // Timing-sensitive suites share two cores and one PostgreSQL server, so files run one at a time.
    fileParallelism: false,
    // Generous: a busy machine is not a failure, and a test that hangs is noticed all the same.
    testTimeout: 60_000,
  },
});
