import { defineConfig } from 'vitest/config';
import { defineVitestProject } from '@nuxt/test-utils/config';

import { resolve } from 'path';
const r = (p: string) => resolve(__dirname, p);

// Define a set of module aliases to file directories (Mirrors the .nuxt/tsconfig.json's compiler "paths")
export const alias: Record<string, string> = {
  '~': r('./app'),
  '~/': r('./app/'),
  '~~': r('./app'),
  '~~/': r('./app/'),
  '@': r('./app'),
  '@/': r('./app/'),
  '@@': r('./app'),
  '@@/': r('./app/'),
  '#testSupport': r('./test/support'),
  '#testSupport/': r('./test/support/'),
  assets: r('./app/assets'),
  public: r('./app/public')
};

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          alias: alias,
          name: 'unit',
          include: ['test/unit/**/*.{test,spec}.{ts,js}'],
          environment: 'jsdom',
          typecheck: {
            // Use the Node tsconfig for type checking and import resolution
            tsconfig: './.nuxt/tsconfig.node.json'
          }
        }
      },
      await defineVitestProject({
        extends: true,
        test: {
          name: 'nuxt',
          include: ['test/nuxt/**/*.{test,spec}.{ts,js}'],
          environment: 'nuxt'
        }
      })
    ],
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
