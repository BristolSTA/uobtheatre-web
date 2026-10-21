import { defineConfig } from 'vitest/config';
import { defineVitestProject } from '@nuxt/test-utils/config';

import { resolve } from 'path';
const r = (p: string) => resolve(__dirname, p);

// Define a set of module aliases to file directories (Mirrors the .nuxt/tsconfig.json's compiler "paths")
export const alias: Record<string, string> = {
  '~': r('.'),
  '~/': r('./'),
  '~~': r('.'),
  '~~/': r('./'),
  '@@': r('.'),
  '@': r('.'),
  '@/': r('./'),
  '@@/': r('./'),
  '#testSupport': r('./tests/unit/support'),
  '#tailwind-config': r('./tailwind.config'),
  assets: r('./assets'),
  public: r('./public')
};

export default defineConfig({
  resolve: {
    alias
  },
  test: {
    projects: [
      await defineVitestProject({
        extends: true,
        test: {
          name: 'nuxt',
          include: ['tests/unit/**/*.{test,spec}.{ts,js}'],
          environment: 'nuxt'
        }
      })
    ],
    restoreMocks: true,
    coverage: {
      include: [
        'classes/**',
        'components/**',
        'composables/**',
        'enums/**',
        'errors/**',
        'exceptions/**',
        'layouts/**',
        'middleware/**',
        'pages/**',
        'plugins/**',
        'services/**',
        'store/**',
        'utils/**'
      ],
      exclude: ['**/README.md'],
      thresholds: {
        lines: 45.99
      }
    }
  }
});
