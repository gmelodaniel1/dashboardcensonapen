/**
 * Verificador das fronteiras de arquitetura (SPEC §3.2).
 *
 * Função pura: recebe `{ path, source }[]` e devolve as violações. É uma segunda rede de
 * segurança, independente do ESLint (que aplica a mesma tabela via `no-restricted-imports`).
 * Se mudar a tabela, atualize os dois: `eslint.config.mjs` e as regras abaixo.
 */

export interface SourceFile {
  /** Caminho relativo à raiz do projeto (ex.: `src/features/kpis/KpiRow.tsx`). */
  path: string;
  source: string;
}

export interface Violation {
  file: string;
  /** Texto do import, exatamente como escrito no código. */
  specifier: string;
  /** Linha (1-based) em que o import começa. */
  line: number;
  message: string;
}

type Target =
  | { kind: 'internal'; path: string } // caminho relativo à raiz, sem extensão (ex.: `src/domain/schemas/enums`)
  | { kind: 'package'; name: string }; // nome raiz do pacote (ex.: `next` para `next/cache`)

interface Rule {
  /** `undefined` = aceito. Texto = motivo da violação. */
  check(from: string, target: Target): string | undefined;
}

const inDir = (path: string, dir: string): boolean => path === dir || path.startsWith(`${dir}/`);
const inAnyDir = (path: string, dirs: readonly string[]): boolean =>
  dirs.some((dir) => inDir(path, dir));

const MOCK_DIR = 'src/server/repositories/mock';
const SHEET_DIR = 'src/server/repositories/spreadsheet';
const CONTAINER = 'src/server/container';

// ─── utilidades de caminho ──────────────────────────────────────────────────────

const toPosix = (path: string): string => path.replace(/\\/g, '/');

/** Resolve `a/b/../c` e `./x` de forma puramente textual (sem tocar o disco). */
function normalizePath(path: string): string {
  const out: string[] = [];
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return out.join('/');
}

function dirname(path: string): string {
  const i = path.lastIndexOf('/');
  return i === -1 ? '' : path.slice(0, i);
}

function stripExtension(path: string): string {
  return path.replace(/\.(d\.)?(tsx?|mts|cts|jsx?|mjs|cjs)$/, '');
}

function packageName(specifier: string): string {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : (parts[0] ?? specifier);
}

function resolveSpecifier(fromPath: string, specifier: string): Target {
  if (specifier.startsWith('@/')) {
    return { kind: 'internal', path: stripExtension(`src/${specifier.slice(2)}`) };
  }
  if (specifier.startsWith('.')) {
    const joined = normalizePath(`${dirname(fromPath)}/${specifier}`);
    return { kind: 'internal', path: stripExtension(joined) };
  }
  return { kind: 'package', name: packageName(specifier) };
}

// ─── extração de imports ────────────────────────────────────────────────────────

interface ImportRef {
  specifier: string;
  line: number;
}

/** Troca comentários por espaços/quebras de linha, preservando as posições das linhas. */
function stripComments(source: string): string {
  const blank = (match: string): string => match.replace(/[^\n]/g, ' ');
  return source
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, p1: string) => `${p1}${blank(m.slice(p1.length))}`);
}

// `import x from 'a'`, `import 'a'`, `import type {…} from 'a'`, `export * from 'a'`, `export {…} from 'a'`
const STATIC_IMPORT = /\b(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\sfrom\s+)?(['"])([^'"\n]+)\1/g;
const DYNAMIC_IMPORT = /\bimport\(\s*(['"])([^'"\n]+)\1\s*\)/g;

function extractImports(source: string): ImportRef[] {
  const clean = stripComments(source);
  const refs: ImportRef[] = [];
  for (const regex of [STATIC_IMPORT, DYNAMIC_IMPORT]) {
    for (const match of clean.matchAll(regex)) {
      const specifier = match[2];
      if (specifier === undefined) continue;
      const line = clean.slice(0, match.index).split('\n').length;
      refs.push({ specifier, line });
    }
  }
  return refs.sort((a, b) => a.line - b.line);
}

// ─── regras (tabela da SPEC §3.2) ───────────────────────────────────────────────

/** `allowDirs`: diretórios internos aceitos. `packages`: `'any'` ou lista de pacotes aceitos. */
function allowlistRule(opts: {
  layer: string;
  internal: readonly string[];
  internalExact?: readonly string[];
  forbiddenPackages?: readonly string[];
  onlyPackages?: readonly string[];
}): Rule {
  return {
    check(_from, target) {
      if (target.kind === 'package') {
        if (opts.onlyPackages && !opts.onlyPackages.includes(target.name)) {
          return `${opts.layer} só pode importar ${opts.onlyPackages.map((p) => `"${p}"`).join(', ')} (pacote "${target.name}")`;
        }
        if (opts.forbiddenPackages?.includes(target.name)) {
          return `${opts.layer} não pode importar "${target.name}"`;
        }
        return undefined;
      }
      if (inAnyDir(target.path, opts.internal)) return undefined;
      if (opts.internalExact?.includes(target.path)) return undefined;
      return `${opts.layer} não pode importar "${target.path}"`;
    },
  };
}

const LAYER_RULES: { appliesTo: (path: string) => boolean; rule: Rule }[] = [
  {
    appliesTo: (p) => inDir(p, 'src/domain'),
    rule: allowlistRule({
      layer: 'domain/**',
      internal: ['src/domain'],
      onlyPackages: ['zod'],
    }),
  },
  {
    appliesTo: (p) => inDir(p, 'src/server/engine'),
    rule: allowlistRule({
      layer: 'server/engine/**',
      internal: ['src/domain', 'src/server/engine'],
      forbiddenPackages: ['react', 'react-dom', 'next'],
    }),
  },
  {
    appliesTo: (p) => inDir(p, 'src/server/repositories'),
    rule: allowlistRule({
      layer: 'server/repositories/**',
      // `reference`: a planilha e o gerador resolvem municípios (D30). Ver SPEC §3.2.
      internal: ['src/domain', 'src/server/repositories', 'src/server/reference'],
    }),
  },
  {
    appliesTo: (p) => inDir(p, 'src/server/reference'),
    rule: allowlistRule({
      layer: 'server/reference/**',
      internal: ['src/domain', 'src/server/reference'],
    }),
  },
  {
    appliesTo: (p) => inDir(p, 'src/server/services'),
    rule: allowlistRule({
      layer: 'server/services/**',
      internal: ['src/domain', 'src/server/engine', 'src/server/services'],
      internalExact: ['src/server/repositories/INapenDataRepository'], // só a interface
    }),
  },
  {
    appliesTo: (p) => inDir(p, 'src/features') || inDir(p, 'src/components'),
    rule: {
      check(from, target) {
        const layer = inDir(from, 'src/features') ? 'features/**' : 'components/**';
        if (target.kind === 'internal' && target.path === 'src/domain/schemas/entities') {
          return `${layer} só pode usar os DTOs de domain/schemas/dtos.ts, não as entidades`;
        }
        return allowlistRule({
          layer,
          internal: ['src/domain', 'src/lib', 'src/features', 'src/components', 'src/styles'],
        }).check(from, target);
      },
    },
  },
  {
    appliesTo: (p) => inDir(p, 'src/app'),
    rule: allowlistRule({
      layer: 'app/**',
      internal: [
        'src/domain',
        'src/lib',
        'src/features',
        'src/components',
        'src/styles',
        'src/app',
        'src/server/http',
      ],
      internalExact: [CONTAINER],
    }),
  },
];

/** Implementações concretas do repositório: só o container (e elas mesmas) podem importá-las. */
const implementationIsolation: Rule = {
  check(from, target) {
    if (target.kind !== 'internal') return undefined;
    for (const dir of [MOCK_DIR, SHEET_DIR]) {
      if (inDir(target.path, dir) && !inDir(from, dir) && stripExtension(from) !== CONTAINER) {
        return `"${dir}" só pode ser importado por server/container.ts e por testes`;
      }
    }
    return undefined;
  },
};

// ─── API pública ────────────────────────────────────────────────────────────────

/** Testes e fixtures ficam fora das regras (precisam importar vitest, mocks etc.). */
export function isExemptFile(path: string): boolean {
  return (
    /\.test\.[cm]?[tj]sx?$/.test(path) || path.startsWith('test/') || path.startsWith('scripts/')
  );
}

export function findViolations(files: readonly SourceFile[]): Violation[] {
  const violations: Violation[] = [];

  for (const file of files) {
    const path = toPosix(file.path);
    if (isExemptFile(path)) continue;

    const rules: Rule[] = [
      implementationIsolation,
      ...LAYER_RULES.filter((layer) => layer.appliesTo(path)).map((layer) => layer.rule),
    ];

    for (const ref of extractImports(file.source)) {
      const target = resolveSpecifier(path, ref.specifier);
      for (const rule of rules) {
        const message = rule.check(path, target);
        if (message !== undefined) {
          violations.push({ file: path, specifier: ref.specifier, line: ref.line, message });
          break; // uma violação por import
        }
      }
    }
  }

  return violations;
}
