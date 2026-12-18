import { describe, expect, it } from 'vitest';

import { TaxonomyDTO } from '../schemas/dtos';
import { buildTaxonomyDTO } from './taxonomy-dto';

describe('buildTaxonomyDTO', () => {
  const taxonomy = buildTaxonomyDTO();

  it('passa em TaxonomyDTO', () => {
    expect(TaxonomyDTO.safeParse(taxonomy).success).toBe(true);
  });

  it('traz rótulos pt-BR, as 27 UFs com região e as condições agrupadas', () => {
    expect(taxonomy.labels.modalities.iTBS_cTBS).toBe('iTBS/cTBS');
    expect(taxonomy.labels.access.SUS_GRATUITO).toBe('SUS');
    expect(taxonomy.labels.ageGroups.ADULTOS).toBe('Adultos (18 a 59 anos)');
    expect(taxonomy.labels.statuses.ATIVO).toBe('Em funcionamento');
    expect(taxonomy.ufs).toHaveLength(27);
    expect(taxonomy.ufs.find((u) => u.code === 'PE')).toEqual({
      code: 'PE',
      name: 'Pernambuco',
      region: 'Nordeste',
    });
    expect(taxonomy.conditionGroups).toHaveLength(6);
    expect(taxonomy.conditionGroups.flatMap((g) => g.conditions)).toHaveLength(25);
    expect(taxonomy.conditionGroups[2]).toMatchObject({
      id: 'DOR_CRONICA',
      label: 'Dor crônica',
    });
  });

  it('é determinístico', () => {
    expect(buildTaxonomyDTO()).toEqual(taxonomy);
  });
});
