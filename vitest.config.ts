import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.unit.spec.ts'],
    coverage: {
      provider: 'v8',
      include: [
        'src/**/*.service.ts',
        'src/**/guards/*.ts',
        'src/**/decorators/*.ts',
      ],
      exclude: [
        'src/**/*.spec.ts',
        'src/prisma/**',
        'src/common/middleware/**',
        'src/**/*.module.ts',
      ],
      thresholds: {
        lines: 90,
        branches: 85,
      },
      reporter: ['text', 'lcov'],
    },
  },
});
