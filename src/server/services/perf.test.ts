import { describe, expect, it } from 'vitest';

import { InMemorySnapshotCache } from '../../../test/fakes/InMemorySnapshotCache';
import { SwitchableRepository } from '../../../test/fakes/SwitchableRepository';
import { buildIndex } from '../engine/dataset-index';
import { generateDataset } from '../repositories/mock/generator';
import { createDashboardService } from './dashboard.service';
import { createDatasetLoader } from './dataset-loader';

// Orçamentos da SPEC §19 com o dataset GERADO (80 centros, 300 profissionais): buildIndex < 100 ms
// e getDashboard < 50 ms. Os limites são multiplicados por 3 (CI e máquinas lentas) e cada teste
// tenta até 3 vezes, para não ficar instável. O objetivo é pegar regressões grosseiras, não microbenchmarks.
const TOLERANCE = 3;
const dataset = generateDataset({ seed: 2018 });

/** Menor tempo (ms) de `runs` execuções, depois de um aquecimento (JIT). */
function bestOf(runs: number, fn: () => unknown): number {
  fn();
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    fn();
    best = Math.min(best, performance.now() - start);
  }
  return best;
}

describe('desempenho do motor (dataset gerado)', () => {
  it('buildIndex < 100 ms', { retry: 2 }, () => {
    expect(bestOf(5, () => buildIndex(dataset))).toBeLessThan(100 * TOLERANCE);
  });

  it(
    'getDashboard (KPIs, facetas, gráficos e mapa) < 50 ms, sem filtros e com filtros',
    { retry: 2 },
    async () => {
      const loader = createDatasetLoader({
        repository: new SwitchableRepository(dataset),
        cache: new InMemorySnapshotCache(),
        logError: () => {},
      });
      const service = createDashboardService({ loadIndex: loader.loadIndex });
      await service.getDashboard({}); // carrega snapshot e índice

      for (const filters of [
        {},
        { states: ['SP' as const] },
        { modalities: ['rTMS' as const], access: ['SUS_GRATUITO' as const] },
        { q: 'neuro' },
      ]) {
        const runs: number[] = [];
        for (let i = 0; i < 5; i++) {
          const start = performance.now();
          await service.getDashboard(filters);
          runs.push(performance.now() - start);
        }
        expect(Math.min(...runs), JSON.stringify(filters)).toBeLessThan(50 * TOLERANCE);
      }
    },
  );
});
