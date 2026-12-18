import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import { MapDTO } from '@/domain/schemas/dtos';
import { UF } from '@/domain/schemas/enums';
import type { DashboardFilters } from '@/domain/schemas/filters';

import { buildIndex } from './dataset-index';
import { computeMap } from './map';

const index = buildIndex(miniDataset);
const map = (f: DashboardFilters) => computeMap(index, f);
const state = (m: ReturnType<typeof computeMap>, uf: string) => {
  const s = m.states.find((x) => x.uf === uf);
  if (!s) throw new Error(`UF ${uf}`);
  return s;
};

describe('computeMap: forma', () => {
  it('passa em MapDTO.parse e tem as 27 UFs, inclusive as zeradas', () => {
    for (const f of [
      {},
      { states: ['PE'] },
      { states: ['PE', 'SP'] },
      { regions: ['Sul'], states: ['PE'] },
    ] as DashboardFilters[]) {
      const m = map(f);
      expect(MapDTO.safeParse(m).success).toBe(true);
      expect(m.states.map((s) => s.uf)).toEqual([...UF.options]);
    }
  });

  it('national: totais do país (professionals deduplicado = KPI 2)', () => {
    expect(map({}).national).toEqual({ centers: 9, professionals: 12, equipmentUnits: 12 });
  });

  it('markers exclui centros sem coordenadas; centersWithoutCoordinates está correto', () => {
    const m = map({});
    expect(m.markers).toHaveLength(8);
    expect(m.markers.some((x) => x.id === 'c5')).toBe(false);
    expect(m.centersWithoutCoordinates).toBe(1);
    const lana = m.markers.find((x) => x.id === 'c1');
    expect(lana).toMatchObject({
      acronym: 'LANA',
      city: 'Recife',
      cityIbgeCode: '2611606',
      stateCode: 'PE',
    });
    expect(lana?.modalities).toEqual(['tDCS', 'rTMS']);
  });
});

describe('computeMap: nível Brasil ignora o filtro de UF (como uma faceta)', () => {
  it('M1: com states=[PE], states[] mostra os números de TODAS as UFs e focus.uf é PE', () => {
    const m = map({ states: ['PE'] });
    expect(state(m, 'PE').centers).toBe(2);
    expect(state(m, 'SP').centers).toBe(2);
    expect(state(m, 'RS').centers).toBe(1);
    expect(m.national.centers).toBe(9);
    expect(m.focus?.uf).toBe('PE');
  });

  it('M1 (cont.): os markers e centersWithoutCoordinates seguem o escopo normal (só PE)', () => {
    const m = map({ states: ['PE'] });
    expect(m.markers.map((x) => x.id)).toEqual(['c1', 'c9']);
  });

  it('M2: com states=[PE,SP] (2 UFs), focus é null', () => {
    expect(map({ states: ['PE', 'SP'] }).focus).toBeNull();
    expect(map({}).focus).toBeNull();
  });

  it('M3: com types=[PRIVATE_CLINIC], states[] respeita o filtro de tipo', () => {
    const m = map({ types: ['PRIVATE_CLINIC'] });
    expect(state(m, 'PE').centers).toBe(1); // c9
    expect(state(m, 'SP').centers).toBe(1); // c2
    expect(state(m, 'TO').centers).toBe(1); // c7
    expect(state(m, 'RS').centers).toBe(0);
    expect(m.national.centers).toBe(3);
  });
});

describe('computeMap: profissionais por UF (D31)', () => {
  it('M4: o profissional com vínculos em PE e SP conta 1 em PE, 1 em SP e 1 no total nacional', () => {
    const m = map({});
    expect(state(m, 'PE').professionals).toBe(4); // p1, p2, p12 (c1) + p3 (c9)
    expect(state(m, 'SP').professionals).toBe(4); // p2, p4 (c2) + p5, p6 (c3)
    expect(m.national.professionals).toBe(12);
    const sumOfStates = m.states.reduce((sum, s) => sum + s.professionals, 0);
    expect(sumOfStates).toBe(13); // 12 pessoas, p2 contado em 2 UFs
  });

  it('equipmentUnits por UF soma a quantity de E* naquela UF', () => {
    const m = map({});
    expect(state(m, 'PE').equipmentUnits).toBe(4); // e1 2 + e2 1 + e10 1
    expect(state(m, 'SP').equipmentUnits).toBe(1); // e3 1 + e4 0
    expect(state(m, 'RS').equipmentUnits).toBe(4); // e5 1 + e6 3
  });
});

describe('computeMap: cartão da UF', () => {
  it('M6: topModalities tem no máx. 3, por nº de centros, empate na ordem do enum', () => {
    const pe = state(map({}), 'PE');
    // c1 {tDCS, rTMS}; c9 {tDCS, rTMS, Neurofeedback_EEG}: tDCS 2, rTMS 2, Neurofeedback 1
    expect(pe.topModalities).toEqual(['tDCS', 'rTMS', 'Neurofeedback_EEG']);
    expect(state(map({}), 'SP').topModalities).toEqual(['rTMS', 'tDCS']);
    expect(state(map({}), 'AC').topModalities).toEqual([]);
    for (const s of map({}).states) expect(s.topModalities.length).toBeLessThanOrEqual(3);
  });

  it('M6: shareOfNationalCenters soma 1 quando há centros e 0 quando não há', () => {
    const m = map({});
    const total = m.states.reduce((sum, s) => sum + s.shareOfNationalCenters, 0);
    expect(total).toBeCloseTo(1, 10);
    expect(state(m, 'PE').shareOfNationalCenters).toBeCloseTo(2 / 9, 10);
    const empty = map({ regions: ['Norte'], types: ['HOSPITAL'] }); // nenhum hospital no Norte
    expect(empty.states.every((s) => s.shareOfNationalCenters === 0)).toBe(true);
  });

  it('M7: byLegalNature de cada UF tem as 4 chaves', () => {
    for (const s of map({}).states) {
      expect(Object.keys(s.byLegalNature).sort()).toEqual([
        'FILANTROPICO',
        'MISTO',
        'PRIVADO',
        'PUBLICO',
      ]);
    }
    expect(state(map({}), 'SP').byLegalNature).toEqual({
      PUBLICO: 0,
      PRIVADO: 1,
      FILANTROPICO: 1,
      MISTO: 0,
    });
  });
});

describe('computeMap: nível Estado (focus)', () => {
  it('M5: só traz municípios com centro; 2 centros no mesmo município somam; centerList por nome', () => {
    const focus = map({ states: ['PE'] }).focus;
    expect(focus?.municipalities).toHaveLength(1);
    const recife = focus?.municipalities[0];
    expect(recife).toMatchObject({
      ibgeCode: '2611606',
      name: 'Recife',
      centers: 2,
      professionals: 4,
      equipmentUnits: 4,
    });
    expect(recife?.centerList.map((c) => c.name)).toEqual([
      'Clínica Esperança',
      'Laboratório de Neuromodulação e Reabilitação',
    ]);
    expect(recife?.centerList[1]?.acronym).toBe('LANA');
  });

  it('M5: em SP, 2 municípios (Campinas e São Paulo), ordenados por nome', () => {
    const focus = map({ states: ['SP'] }).focus;
    expect(focus?.municipalities.map((m) => m.name)).toEqual(['Campinas', 'São Paulo']);
    expect(focus?.municipalities.map((m) => m.ibgeCode)).toEqual(['3509502', '3550308']);
  });

  it('o focus usa o escopo NORMAL: com states=[PE] e types=[PRIVATE_CLINIC], só o c9', () => {
    const focus = map({ states: ['PE'], types: ['PRIVATE_CLINIC'] }).focus;
    expect(focus?.municipalities[0]).toMatchObject({ centers: 1, professionals: 1 });
    expect(focus?.municipalities[0]?.centerList.map((c) => c.id)).toEqual(['c9']);
  });

  it('UF sem nenhum centro no escopo: focus existe, sem municípios', () => {
    const focus = map({ states: ['AC'] }).focus;
    expect(focus).toEqual({ uf: 'AC', municipalities: [] });
  });

  it('LGPD e modo Censo: centros publicOnMap=false não entram em markers/centerList e aplicadores/equipamentos agregados somam aos totais', () => {
    const base = miniDataset.centers[0];
    if (!base) throw new Error('missing base center');
    const privateWithCounts = {
      ...miniDataset,
      centers: [
        ...miniDataset.centers,
        {
          ...base,
          id: 'c_privado',
          name: 'Clínica Sigilosa',
          acronym: undefined,
          publicOnMap: false,
          applicatorsCount: 5,
          equipmentCount: 4,
          location: {
            ...base.location,
            coordinates: { lat: -8.05, lng: -34.88 },
          },
        },
      ],
    };
    const idx = buildIndex(privateWithCounts);
    const result = computeMap(idx, { states: ['PE'] });

    expect(result.national.centers).toBe(10);
    expect(result.national.professionals).toBe(12 + 5);
    expect(result.national.equipmentUnits).toBe(12 + 4);
    expect(result.markers.some((m) => m.id === 'c_privado')).toBe(false);
    const recife = result.focus?.municipalities.find((m) => m.ibgeCode === '2611606');
    expect(recife?.centers).toBe(3);
    expect(recife?.centerList.some((c) => c.id === 'c_privado')).toBe(false);
  });
});
