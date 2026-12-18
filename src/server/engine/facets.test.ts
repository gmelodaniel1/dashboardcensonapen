import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import { FacetsDTO } from '@/domain/schemas/dtos';
import {
  AccessType,
  CenterType,
  LegalNature,
  MacroRegion,
  Modality,
  Pillar,
  Profession,
  UF,
} from '@/domain/schemas/enums';
import type { DashboardFilters } from '@/domain/schemas/filters';
import { CONDITIONS } from '@/domain/taxonomy/conditions';

import { buildIndex } from './dataset-index';
import { computeFacets } from './facets';

const index = buildIndex(miniDataset);
const facets = (f: DashboardFilters) => computeFacets(index, f);
const count = (options: { value: string; count: number }[], value: string) =>
  options.find((o) => o.value === value)?.count;

describe('computeFacets: estrutura', () => {
  it('a saída passa em FacetsDTO.parse', () => {
    expect(FacetsDTO.safeParse(facets({})).success).toBe(true);
    expect(FacetsDTO.safeParse(facets({ states: ['PE'], q: 'silva' })).success).toBe(true);
  });

  it('todas as opções de cada enum/taxonomia aparecem, na ordem do enum', () => {
    const f = facets({});
    expect(f.regions.map((o) => o.value)).toEqual([...MacroRegion.options]);
    expect(f.states.map((o) => o.value)).toEqual([...UF.options]);
    expect(f.types.map((o) => o.value)).toEqual([...CenterType.options]);
    expect(f.natures.map((o) => o.value)).toEqual([...LegalNature.options]);
    expect(f.pillars.map((o) => o.value)).toEqual([...Pillar.options]);
    expect(f.modalities.map((o) => o.value)).toEqual([...Modality.options]);
    expect(f.access.map((o) => o.value)).toEqual([...AccessType.options]);
    expect(f.professions.map((o) => o.value)).toEqual([...Profession.options]);
    expect(f.conditions.map((o) => o.value)).toEqual(CONDITIONS.map((c) => c.id));
    expect(f.conditions.every((o, i) => o.group === CONDITIONS[i]?.group)).toBe(true);
  });

  it('selected reflete os filtros ativos', () => {
    const f = facets({ states: ['PE'], modalities: ['tDCS', 'rTMS'], verified: true });
    expect(f.states.filter((o) => o.selected).map((o) => o.value)).toEqual(['PE']);
    expect(f.modalities.filter((o) => o.selected).map((o) => o.value)).toEqual(['tDCS', 'rTMS']);
    expect(f.verified.selected).toBe(true);
    expect(facets({}).verified.selected).toBe(false);
  });
});

describe('computeFacets: contagens', () => {
  it('sem filtros, o count de cada estado é o nº de centros daquela UF no mini-dataset', () => {
    const f = facets({});
    for (const uf of UF.options) {
      const expected = miniDataset.centers.filter((c) => c.location.stateCode === uf).length;
      expect(count(f.states, uf), uf).toBe(expected);
    }
    expect(f.regions.reduce((sum, o) => sum + o.count, 0)).toBe(9);
  });

  it('FC1: com states=[PE], a faceta states mostra os counts de TODAS as UFs (ignora o próprio filtro)', () => {
    const f = facets({ states: ['PE'] });
    expect(count(f.states, 'PE')).toBe(2);
    expect(count(f.states, 'SP')).toBe(2);
    expect(count(f.states, 'RS')).toBe(1);
    // as demais facetas, ao contrário, respeitam states=[PE]
    expect(count(f.types, 'PUBLIC_ACADEMIC')).toBe(1); // c1
    expect(count(f.types, 'PRIVATE_CLINIC')).toBe(1); // c9
    expect(count(f.types, 'HOSPITAL')).toBe(0);
  });

  it('as outras facetas respeitam os demais filtros (types=[HOSPITAL] → states só c3/SP e c6/DF)', () => {
    const f = facets({ types: ['HOSPITAL'] });
    expect(count(f.states, 'SP')).toBe(1);
    expect(count(f.states, 'DF')).toBe(1);
    expect(count(f.states, 'PE')).toBe(0);
    expect(count(f.types, 'PRIVATE_CLINIC')).toBe(3); // a faceta types ignora o próprio filtro
  });

  it('FC2: com access=[SUS], o count de modalities.rTMS só considera serviços rTMS+SUS (c1 não conta)', () => {
    const f = facets({ access: ['SUS_GRATUITO'] });
    expect(count(f.modalities, 'rTMS')).toBe(1); // só c3; sem a correlação, c1 também contaria
    expect(count(f.modalities, 'tDCS')).toBe(3); // c1 (s2), c8 (s10), c9 (s14)
  });

  it('FC2 (cont.): com modalities=[rTMS], o count de access.SUS exige serviço rTMS+SUS', () => {
    const f = facets({ modalities: ['rTMS'] });
    expect(count(f.access, 'SUS_GRATUITO')).toBe(1); // c3
    expect(count(f.access, 'PARTICULAR')).toBe(2); // c2 (s3) e c9 (s12)
    expect(count(f.access, 'PESQUISA_VOLUNTARIOS')).toBe(1); // c1 (s1: rTMS em pesquisa)
  });

  it('FC3: opções com count 0 aparecem na lista', () => {
    const f = facets({});
    expect(count(f.modalities, 'iTBS_cTBS')).toBe(0); // só equipamento com quantity 0
    expect(count(f.modalities, 'LIFU_tFUS')).toBe(0);
    expect(f.modalities).toHaveLength(Modality.options.length);
  });

  it('a faceta de condições mantém a correlação com modalities e access', () => {
    const f = facets({ modalities: ['rTMS'], access: ['SUS_GRATUITO'] });
    expect(count(f.conditions, 'depressao-refrataria')).toBe(1); // s5 (c3)
    expect(count(f.conditions, 'parkinson')).toBe(0);
  });

  it('professions: conta centros com a profissão, respeitando os demais filtros', () => {
    const f = facets({ states: ['PE'] });
    expect(count(f.professions, 'Médico')).toBe(1); // c1
    expect(count(f.professions, 'Psicólogo')).toBe(1); // c9 (p3)
    expect(count(f.professions, 'Engenheiro')).toBe(0);
  });

  it('com busca (q), as contagens respeitam a busca', () => {
    const f = facets({ q: 'silva' });
    expect(count(f.states, 'PE')).toBe(2); // c1 e c9
    expect(count(f.states, 'SP')).toBe(1); // c2
    expect(count(f.states, 'RS')).toBe(0);
  });
});

describe('computeFacets: grupos de condições e verified', () => {
  it('conditionGroups conta centros DISTINTOS (c8 tem tea e tdah e conta 1)', () => {
    const groups = Object.fromEntries(facets({}).conditionGroups.map((g) => [g.group, g.count]));
    expect(groups.NEUROPEDIATRIA).toBe(2); // c8 (tea+tdah → 1) + c9 (tdah)
    expect(groups.SAUDE_MENTAL).toBe(4); // c1, c2, c3, c9
    expect(groups.REABILITACAO_NEUROFUNCIONAL).toBe(3); // c1, c2, c9
    expect(groups.DOR_CRONICA).toBe(2); // c4, c2
    expect(groups.COMUNICACAO_DEGLUTICAO).toBe(1); // c7 (afasia+disfagia → 1)
    expect(groups.COGNICAO_ENVELHECIMENTO).toBe(0);
  });

  it('conditionGroups ignora o próprio filtro de conditions', () => {
    const groups = Object.fromEntries(
      facets({ conditions: ['avc'] }).conditionGroups.map((g) => [g.group, g.count]),
    );
    expect(groups.SAUDE_MENTAL).toBe(4);
  });

  it('verified.count = centros verificados com os demais filtros aplicados', () => {
    expect(facets({}).verified.count).toBe(5); // c1, c3, c4, c6, c8
    expect(facets({ states: ['PE'] }).verified.count).toBe(1); // c1
    expect(facets({ verified: true }).verified.count).toBe(5); // ignora o próprio filtro
  });
});
