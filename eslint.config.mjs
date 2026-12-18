import nextVitals from 'eslint-config-next/core-web-vitals';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

/**
 * Fronteiras de arquitetura (SPEC §3.2), via `no-restricted-imports`.
 *
 * Cada camada declara uma *lista de permissão* de imports internos (alias `@/`).
 * Importante: no flat config, um bloco posterior SUBSTITUI a configuração da mesma regra
 * em um bloco anterior para os mesmos arquivos. Por isso cada camada já inclui
 * `implementationIsolation` na própria lista.
 *
 * Imports relativos que saem da camada (`../../server/...`) não são pegos pelo ESLint;
 * quem cobre isso é `test/architecture.test.ts` (segunda rede, independente).
 */
const MOCK_OR_SHEET = '^@/server/repositories/(mock|spreadsheet)(/|$)';

const implementationIsolation = {
  regex: MOCK_OR_SHEET,
  message:
    'As implementações concretas do repositório (mock/spreadsheet) só podem ser importadas por server/container.ts e por testes.',
};

/** Qualquer `@/…` fora da lista de permissão é proibido. */
const onlyInternal = (allowed, message) => ({
  regex: `^@/(?!(${allowed.join('|')})(/|$))`,
  message,
});

const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

const TESTS = ['**/*.test.{ts,tsx}'];

export default defineConfig([
  globalIgnores(['.next/**', 'out/**', 'coverage/**', 'node_modules/**', 'next-env.d.ts']),
  ...nextVitals,
  ...tseslint.configs.strict,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // ── Fronteiras de arquitetura ─────────────────────────────────────────────────
  // Regra base: ninguém, exceto o container, importa mock/spreadsheet (nem as camadas sem regra própria).
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      ...TESTS,
      'src/server/container.ts',
      'src/server/repositories/mock/**',
      'src/server/repositories/spreadsheet/**',
    ],
    rules: restrict(implementationIsolation),
  },
  {
    // domain: nada além de zod
    files: ['src/domain/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: restrict({
      regex: '^(?!zod$|@/domain/|\\.{1,2}/).+',
      message: 'domain/** só pode importar "zod" e outros módulos de domain/** (SPEC §3.2).',
    }),
  },
  {
    // engine: puro. Sem repositórios, serviços, React nem Next.
    files: ['src/server/engine/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: restrict(
      implementationIsolation,
      onlyInternal(
        ['domain', 'server/engine'],
        'server/engine/** só pode importar domain/** e o próprio engine.',
      ),
      {
        regex: '^(react|react-dom|next)(/|$)',
        message: 'server/engine/** é puro: sem React nem next/* (SPEC §3.2).',
      },
    ),
  },
  {
    // repositórios (inclui mock/ e spreadsheet/, que escapam da regra base acima)
    files: ['src/server/repositories/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: restrict(
      onlyInternal(
        ['domain', 'server/repositories', 'server/reference'],
        'server/repositories/** só pode importar domain/**, server/reference/** e a si mesmo.',
      ),
    ),
  },
  {
    files: ['src/server/reference/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: restrict(
      implementationIsolation,
      onlyInternal(
        ['domain', 'server/reference'],
        'server/reference/** só pode importar domain/**.',
      ),
    ),
  },
  {
    // serviços: engine + domínio + só a INTERFACE do repositório
    files: ['src/server/services/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: restrict(implementationIsolation, {
      regex:
        '^@/(?!(domain|server/engine|server/services)(/|$)|server/repositories/INapenDataRepository$)',
      message:
        'server/services/** só pode importar domain/**, engine/** e a interface INapenDataRepository.',
    }),
  },
  {
    // UI: só DTOs, lib e componentes. Nada de server/** nem de entidades.
    files: ['src/features/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: restrict(
      implementationIsolation,
      onlyInternal(
        ['domain', 'lib', 'features', 'components', 'styles'],
        'features/** e components/** não podem importar server/** nem app/** (SPEC §3.2).',
      ),
      {
        regex: '^@/domain/schemas/entities$',
        message: 'A UI só pode usar os DTOs de domain/schemas/dtos.ts, não as entidades.',
      },
    ),
  },
  {
    // app: container + http + UI. Sem repositórios nem engine.
    files: ['src/app/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: restrict(implementationIsolation, {
      regex:
        '^@/(?!(domain|lib|features|components|styles|app|server/http)(/|$)|server/container$)',
      message:
        'app/** só pode importar server/container, server/http, features, components, domain e lib (SPEC §3.2).',
    }),
  },

  prettier,
]);
