import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fromRoot('./src'),
      // `server-only` lança erro fora de um React Server Component; nos testes vira um módulo vazio.
      'server-only': fromRoot('./test/mocks/server-only.ts'),
    },
  },
  test: {
    setupFiles: ['./test/setup.ts'],
    restoreMocks: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: [
            'src/domain/**/*.test.ts',
            'src/server/**/*.test.ts',
            'src/app/api/**/*.test.ts',
            'test/**/*.test.ts',
          ],
        },
      },
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: [
            'src/features/**/*.test.{ts,tsx}',
            'src/components/**/*.test.{ts,tsx}',
            'src/lib/**/*.test.{ts,tsx}',
          ],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/**/*.d.ts',
        'src/components/ui/**', // componentes base no estilo shadcn
        'src/app/{layout,page,loading,error,not-found}.tsx', // cascas finas, cobertas por build + smoke
        'src/app/api/v1/**/route.ts', // cobertas por api.test.ts (container simulado)
      ],
      // Limites da SPEC §17.1: o `npm run coverage` FALHA se algum não for atingido.
      thresholds: {
        lines: 80,
        branches: 80,
        functions: 80,
        statements: 80,
        'src/server/engine/**': { lines: 90, branches: 90, functions: 90, statements: 90 },
        'src/server/services/**': { lines: 90, branches: 90, functions: 90, statements: 90 },
        'src/domain/**': { lines: 90, branches: 90, functions: 90, statements: 90 },
      },
    },
  },
});
