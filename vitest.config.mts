import { defineConfig } from 'vitest/config';
import { defineVitestProject } from '@nuxt/test-utils/config';

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['test/unit/**/*.{test,spec}.{ts,js}'],
          environment: 'jsdom'
        },
        resolve: {
          // Uses each file's relevant tsconfig to resolve imports
          // Test files therefore can't try to import Nuxt-specific auto-imports,
          // but if they reference utils/composables that do use Nuxt's import aliases, those will be resolved correctly
          tsconfigPaths: true
        }
      },
      await defineVitestProject({
        extends: true,
        test: {
          name: 'nuxt',
          include: ['test/nuxt/**/*.{test,spec}.{ts,js}'],
          environment: 'nuxt',
          setupFiles: 'test/support/setup.ts'
        }
      })
    ],
    globals: true,
    restoreMocks: true,
    coverage: {
      include: [
        'app/components/**',
        'app/composables/**',
        'app/layouts/**',
        'app/middleware/**',
        'app/pages/**',
        'app/store/**',
        'app/utils/**'
      ],
      exclude: ['**/README.md'],
      thresholds: {
        lines: 45.99
      }
    }
  }
});
