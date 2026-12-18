import { describe, expect, it } from 'vitest';

import { findViolations } from './find-violations';

/** Uma única linha de import em `path`: devolve as violações encontradas. */
const check = (path: string, importLine: string) =>
  findViolations([{ path, source: `${importLine}\n` }]);

// [descrição, arquivo que importa, linha de import]
type Case = [string, string, string];

const allowed: Case[] = [
  ['domain → zod', 'src/domain/schemas/enums.ts', "import { z } from 'zod';"],
  [
    'domain → domain (alias)',
    'src/domain/schemas/entities.ts',
    "import { UF } from '@/domain/schemas/enums';",
  ],
  ['domain → domain (relativo)', 'src/domain/schemas/entities.ts', "import { UF } from './enums';"],
  [
    'engine → domain',
    'src/server/engine/kpis.ts',
    "import type { Center } from '@/domain/schemas/entities';",
  ],
  ['engine → engine', 'src/server/engine/kpis.ts', "import { normalize } from './normalize';"],
  [
    'repositories → domain',
    'src/server/repositories/INapenDataRepository.ts',
    "import type { NapenDataset } from '@/domain/schemas/entities';",
  ],
  [
    'repositories → reference',
    'src/server/repositories/spreadsheet/rows-to-dataset.ts',
    "import { resolveMunicipio } from '@/server/reference/municipios';",
  ],
  [
    'mock → seeds do próprio mock',
    'src/server/repositories/mock/generator.ts',
    "import { CITIES } from '@/server/repositories/mock/seeds/cities';",
  ],
  [
    'reference → domain',
    'src/server/reference/municipios.ts',
    "import { ufByIbgeCode } from '@/domain/taxonomy/uf';",
  ],
  [
    'services → engine',
    'src/server/services/dashboard.service.ts',
    "import { computeKpis } from '@/server/engine/kpis';",
  ],
  [
    'services → interface do repositório',
    'src/server/services/dataset-loader.ts',
    "import type { INapenDataRepository } from '@/server/repositories/INapenDataRepository';",
  ],
  [
    'services → next/cache',
    'src/server/services/dataset-loader.ts',
    "import { revalidateTag } from 'next/cache';",
  ],
  [
    'features → domain (DTOs)',
    'src/features/kpis/KpiRow.tsx',
    "import type { DashboardKpisDTO } from '@/domain/schemas/dtos';",
  ],
  [
    'features → lib',
    'src/features/kpis/KpiRow.tsx',
    "import { formatNumber } from '@/lib/format';",
  ],
  [
    'features → components/ui',
    'src/features/kpis/KpiCard.tsx',
    "import { Card } from '@/components/ui/card';",
  ],
  ['app → container', 'src/app/page.tsx', "import { getServices } from '@/server/container';"],
  [
    'app → http',
    'src/app/api/v1/dashboard/route.ts',
    "import { json } from '@/server/http/responses';",
  ],
  [
    'app → features',
    'src/app/page.tsx',
    "import { DashboardShell } from '@/features/layout/DashboardShell';",
  ],
  [
    'container → mock',
    'src/server/container.ts',
    "import { MockNapenRepository } from '@/server/repositories/mock/MockNapenRepository';",
  ],
  [
    'container → spreadsheet',
    'src/server/container.ts',
    "import { SpreadsheetNapenRepository } from '@/server/repositories/spreadsheet/SpreadsheetNapenRepository';",
  ],
  ['reexport (export … from) permitido', 'src/domain/index.ts', "export * from './schemas/enums';"],
];

const forbidden: Case[] = [
  // domain: nada além de zod
  ['domain → outro pacote', 'src/domain/schemas/enums.ts', "import { clsx } from 'clsx';"],
  ['domain → node:fs', 'src/domain/schemas/enums.ts', "import fs from 'node:fs';"],
  ['domain → server', 'src/domain/schemas/enums.ts', "import { x } from '@/server/engine/kpis';"],
  ['domain → lib', 'src/domain/schemas/enums.ts', "import { cn } from '@/lib/cn';"],
  // engine: sem react, next, repositórios, serviços
  ['engine → react', 'src/server/engine/kpis.ts', "import { useState } from 'react';"],
  ['engine → next/*', 'src/server/engine/kpis.ts', "import { cache } from 'next/cache';"],
  [
    'engine → repositories',
    'src/server/engine/kpis.ts',
    "import type { INapenDataRepository } from '@/server/repositories/INapenDataRepository';",
  ],
  [
    'engine → services',
    'src/server/engine/kpis.ts',
    "import { x } from '@/server/services/dashboard.service';",
  ],
  // repositories: sem engine, services, features, app
  [
    'repositories → engine',
    'src/server/repositories/mock/MockNapenRepository.ts',
    "import { buildIndex } from '@/server/engine/dataset-index';",
  ],
  [
    'repositories → services',
    'src/server/repositories/INapenDataRepository.ts',
    "import { x } from '@/server/services/dashboard.service';",
  ],
  [
    'repositories → features',
    'src/server/repositories/INapenDataRepository.ts',
    "import { x } from '@/features/kpis/KpiRow';",
  ],
  [
    'repositories → app',
    'src/server/repositories/INapenDataRepository.ts',
    "import { x } from '@/app/page';",
  ],
  // reference
  [
    'reference → engine',
    'src/server/reference/municipios.ts',
    "import { normalize } from '@/server/engine/normalize';",
  ],
  [
    'reference → features',
    'src/server/reference/municipios.ts',
    "import { x } from '@/features/kpis/KpiRow';",
  ],
  // services: só a interface do repositório
  [
    'services → mock',
    'src/server/services/dashboard.service.ts',
    "import { MockNapenRepository } from '@/server/repositories/mock/MockNapenRepository';",
  ],
  [
    'services → spreadsheet',
    'src/server/services/dashboard.service.ts',
    "import { x } from '@/server/repositories/spreadsheet/SpreadsheetNapenRepository';",
  ],
  [
    'services → features',
    'src/server/services/dashboard.service.ts',
    "import { x } from '@/features/kpis/KpiRow';",
  ],
  // features / components
  [
    'features → repositories',
    'src/features/kpis/KpiRow.tsx',
    "import { x } from '@/server/repositories/INapenDataRepository';",
  ],
  [
    'features → server (engine)',
    'src/features/kpis/KpiRow.tsx',
    "import { computeKpis } from '@/server/engine/kpis';",
  ],
  [
    'features → entidades (só DTOs)',
    'src/features/kpis/KpiRow.tsx',
    "import type { Center } from '@/domain/schemas/entities';",
  ],
  ['features → app', 'src/features/kpis/KpiRow.tsx', "import { x } from '@/app/page';"],
  ['components → server', 'src/components/ui/card.tsx', "import { x } from '@/server/container';"],
  // app
  [
    'app → repositories',
    'src/app/page.tsx',
    "import { x } from '@/server/repositories/INapenDataRepository';",
  ],
  ['app → engine', 'src/app/page.tsx', "import { computeKpis } from '@/server/engine/kpis';"],
  // implementações concretas só pelo container
  [
    'mock fora do container (features)',
    'src/features/kpis/KpiRow.tsx',
    "import { x } from '@/server/repositories/mock/MockNapenRepository';",
  ],
  [
    'mock fora do container (app)',
    'src/app/page.tsx',
    "import { x } from '@/server/repositories/mock/generator';",
  ],
  [
    'mock fora do container (http)',
    'src/server/http/responses.ts',
    "import { x } from '@/server/repositories/mock/generator';",
  ],
  [
    'spreadsheet fora do container',
    'src/server/http/responses.ts',
    "import { x } from '@/server/repositories/spreadsheet/ISheetSource';",
  ],
  [
    'mock importando spreadsheet',
    'src/server/repositories/mock/generator.ts',
    "import { x } from '@/server/repositories/spreadsheet/ISheetSource';",
  ],
  // formas de import
  [
    'import dinâmico',
    'src/features/kpis/KpiRow.tsx',
    "const m = await import('@/server/container');",
  ],
  [
    'export … from',
    'src/features/kpis/index.ts',
    "export { getServices } from '@/server/container';",
  ],
  ['import de efeito colateral', 'src/domain/x.ts', "import 'clsx';"],
  [
    'relativo que escapa da camada',
    'src/features/kpis/KpiRow.tsx',
    "import { x } from '../../server/engine/kpis';",
  ],
];

describe('findViolations: imports permitidos', () => {
  it.each(allowed)('%s', (_name, path, line) => {
    expect(check(path, line)).toEqual([]);
  });
});

describe('findViolations: imports proibidos', () => {
  it.each(forbidden)('%s', (_name, path, line) => {
    const violations = check(path, line);
    expect(violations).toHaveLength(1);
    expect(violations[0]?.file).toBe(path);
  });
});

describe('findViolations: detalhes', () => {
  it('detecta import em várias linhas e informa o specifier e a linha', () => {
    const source = ['import {', '  a,', '  b,', "} from '@/server/engine/kpis';", ''].join('\n');
    const [v] = findViolations([{ path: 'src/features/x.tsx', source }]);
    expect(v).toMatchObject({
      file: 'src/features/x.tsx',
      specifier: '@/server/engine/kpis',
      line: 1,
    });
  });

  it('ignora imports dentro de comentários', () => {
    const source = [
      "// import { x } from '@/server/container';",
      "/* import { y } from '@/server/engine/kpis'; */",
      '',
    ].join('\n');
    expect(findViolations([{ path: 'src/features/x.tsx', source }])).toEqual([]);
  });

  it('arquivos de teste ficam fora das regras', () => {
    expect(check('src/domain/enums.test.ts', "import { describe } from 'vitest';")).toEqual([]);
    expect(
      check(
        'src/features/x.test.tsx',
        "import { Mock } from '@/server/repositories/mock/MockNapenRepository';",
      ),
    ).toEqual([]);
    expect(
      check(
        'test/fixtures/mini-dataset.ts',
        "import { x } from '@/server/repositories/mock/generator';",
      ),
    ).toEqual([]);
  });

  it('normaliza separadores do Windows no caminho', () => {
    expect(check('src\\features\\x.tsx', "import { x } from '@/server/container';")).toHaveLength(
      1,
    );
  });

  it('acumula violações de vários arquivos', () => {
    const files = [
      {
        path: 'src/features/a.tsx',
        source:
          "import { x } from '@/server/container';\nimport { y } from '@/server/engine/kpis';\n",
      },
      { path: 'src/domain/b.ts', source: "import { z } from 'clsx';\n" },
    ];
    expect(findViolations(files)).toHaveLength(3);
  });
});
