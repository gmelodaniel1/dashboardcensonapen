import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import type { NapenDataset } from '@/domain/schemas/entities';
import { AgeGroup } from '@/domain/schemas/enums';

import { computeCharts } from './charts';
import { buildIndex } from './dataset-index';
import { computeScope } from './scope';

describe('computeCharts · séries do III Censo NAPeN', () => {
  it('computa byCondition (máx. 10, ordenado decrescente), byProfession (sem zeros) e byAgeGroup (4 faixas)', () => {
    const dataset: NapenDataset = {
      ...miniDataset,
      centers: miniDataset.centers.map((c, idx) => ({
        ...c,
        ageGroups: idx % 2 === 0 ? ['ADULTOS', 'IDOSOS'] : ['CRIANCAS'],
        conditionIds: idx < 3 ? ['avc', 'dor-cronica'] : ['zumbido'],
        professions: idx === 0 ? ['Enfermeiro', 'Fisioterapeuta'] : ['Fisioterapeuta'],
      })),
    };

    const index = buildIndex(dataset);
    const result = computeCharts(index, computeScope(index, {}));

    expect(result.byCondition).toBeDefined();
    const byCondition = result.byCondition ?? [];
    expect(byCondition.length).toBeLessThanOrEqual(10);
    expect(byCondition.every((c) => c.count > 0)).toBe(true);
    expect(byCondition[0]).toEqual({ conditionId: 'zumbido', count: 6 });

    expect(result.byProfession).toBeDefined();
    const byProfession = result.byProfession ?? [];
    expect(byProfession.every((p) => p.count > 0)).toBe(true);
    expect(byProfession[0]?.profession).toBe('Fisioterapeuta');
    expect(byProfession[0]?.count).toBe(9);
    expect(byProfession.some((p) => p.profession === 'Enfermeiro' && p.count === 1)).toBe(true);

    expect(result.byAgeGroup).toEqual(
      AgeGroup.options.map((ageGroup) => ({
        ageGroup,
        count:
          ageGroup === 'ADULTOS' || ageGroup === 'IDOSOS'
            ? 5
            : ageGroup === 'CRIANCAS'
              ? 4
              : 0,
      })),
    );
  });
});
