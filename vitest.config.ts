import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.unit.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.spec.ts',
        'src/**/*.entity.ts',
        'src/**/*.dto.ts',
        'src/**/*.module.ts',
        'src/**/*.interface.ts',
        'src/**/*.enum.ts',
        'src/main.ts',
        'src/prisma/**',
      ],
      thresholds: {
        lines: 90,
        branches: 85,
      },
      reporter: ['text', 'lcov'],
    },
  },
});
