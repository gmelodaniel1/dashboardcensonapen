import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import type { NapenDataset } from '@/domain/schemas/entities';

import { buildIndex } from './dataset-index';
import { computeRecentCenters } from './projections';
import { computeScope } from './scope';

describe('computeRecentCenters', () => {
  it('ordena por updatedAt decrescente, respeita o limite e exclui centros com publicOnMap: false (LGPD)', () => {
    const datasetWithPrivate: NapenDataset = {
      ...miniDataset,
      centers: miniDataset.centers.map((c, idx) => {
        if (c.id === 'c1') return { ...c, updatedAt: '2026-12-01T10:00:00Z' };
        if (c.id === 'c2') {
          return { ...c, updatedAt: '2026-12-15T10:00:00Z', publicOnMap: false };
        }
        if (c.id === 'c3') return { ...c, updatedAt: '2026-12-10T10:00:00Z' };
        return { ...c, updatedAt: `2026-11-0${(idx % 9) + 1}T10:00:00Z` };
      }),
    };

    const index = buildIndex(datasetWithPrivate);
    const scope = computeScope(index, {});
    const recent = computeRecentCenters(index, scope, 3);

    expect(recent).toHaveLength(3);
    // c2 é o mais recente, mas tem publicOnMap: false → nunca aparece
    expect(recent.map((r) => r.id)).not.toContain('c2');
    expect(recent[0]?.id).toBe('c3');
    expect(recent[1]?.id).toBe('c1');
  });

  it('trata datas inválidas como timestamp 0 e desempata por nome', () => {
    const datasetWithTies: NapenDataset = {
      ...miniDataset,
      centers: miniDataset.centers.map((c) => {
        if (c.id === 'c1') return { ...c, updatedAt: 'invalid-date' };
        if (c.id === 'c3') return { ...c, updatedAt: '2026-12-10T10:00:00Z' };
        return { ...c, updatedAt: '2026-12-10T10:00:00Z' };
      }),
    };

    const index = buildIndex(datasetWithTies);
    const scope = computeScope(index, {});
    const recent = computeRecentCenters(index, scope, 10);

    expect(recent.at(-1)?.id).toBe('c1');
  });
});
