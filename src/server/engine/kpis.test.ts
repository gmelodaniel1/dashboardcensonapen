import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import { DashboardKpisDTO } from '@/domain/schemas/dtos';
import type { DashboardFilters } from '@/domain/schemas/filters';

import { buildIndex } from './dataset-index';
import { computeKpis } from './kpis';
import { computeScope } from './scope';

const index = buildIndex(miniDataset);
const kpis = (filters: DashboardFilters) => computeKpis(index, computeScope(index, filters));

describe('computeKpis', () => {
  it('a saída passa em DashboardKpisDTO.parse', () => {
    for (const f of [
      {},
      { states: ['PE'] },
      { q: 'silva' },
      { regions: ['Sul'], states: ['PE'] },
    ] as DashboardFilters[]) {
      expect(DashboardKpisDTO.safeParse(kpis(f)).success).toBe(true);
    }
  });

  it('sem filtros: totais do mini-dataset', () => {
    const k = kpis({});
    expect(k.centers.total).toBe(9);
    expect(k.professionals.total).toBe(12);
    expect(k.equipment.units).toBe(12);
    expect(k.coverage.totalStates).toBe(27);
  });

  it('K1: profissional em 2 centros de C* conta 1', () => {
    const k = kpis({ states: ['PE', 'SP'] });
    // c1,c2,c3,c9 → p1,p2,p12 (c1) + p2 (c2, repetido) + p4 + p5,p6 + p3 = 7 pessoas distintas
    expect(k.professionals.total).toBe(7);
  });

  it('K2: units = Σ quantity; distinctModels ignora caixa/acento e exclui quantity 0', () => {
    const k = kpis({});
    expect(k.equipment.units).toBe(12); // e4 tem quantity 0
    // e6 "NeuroStim DC-1" e e7 "neurostim dc-1" (fabricante com acento/caixa diferentes) = 1 modelo; e4 (qty 0) fora
    expect(k.equipment.distinctModels).toBe(8);
  });

  it('K2: com modalities=[rTMS], units soma só os equipamentos de E*', () => {
    expect(kpis({ modalities: ['rTMS'] }).equipment.units).toBe(3); // e2 + e3 + e5
  });

  it('K3: cidades homônimas em UFs diferentes contam 2; mesma cidade com 2 centros conta 1', () => {
    const k = kpis({ states: ['TO', 'PR'] });
    expect(k.coverage.cities).toBe(2); // Palmas/TO e Palmas/PR
    expect(k.coverage.states).toBe(2);
    expect(kpis({}).coverage.cities).toBe(8); // Recife (c1 e c9) conta 1
    expect(kpis({}).coverage.states).toBe(7);
  });

  it('K4: a soma de byLegalNature é |C*|, com as 4 chaves sempre presentes', () => {
    const k = kpis({});
    expect(k.centers.byLegalNature).toEqual({
      PUBLICO: 4,
      PRIVADO: 4,
      FILANTROPICO: 1,
      MISTO: 0,
    });
    const filtered = kpis({ natures: ['PUBLICO'] });
    expect(filtered.centers.byLegalNature).toEqual({
      PUBLICO: 4,
      PRIVADO: 0,
      FILANTROPICO: 0,
      MISTO: 0,
    });
    const sum = Object.values(filtered.centers.byLegalNature).reduce((a, b) => a + b, 0);
    expect(sum).toBe(filtered.centers.total);
  });

  it('withLattesOrOrcid conta quem tem Lattes OU ORCID, sem duplicar quem tem os dois', () => {
    // p1 e p6 têm os dois; p2,p4,p7,p11,p12 só Lattes; p3,p10 só ORCID; p5,p8,p9 nenhum
    expect(kpis({}).professionals.withLattesOrOrcid).toBe(9);
  });

  it('com professions=[Médico], o KPI de profissionais conta só médicos (D3)', () => {
    const k = kpis({ professions: ['Médico'] });
    expect(k.professionals.total).toBe(3);
    expect(k.centers.total).toBe(3);
  });

  it('escopo vazio: tudo 0 e totalStates continua 27', () => {
    expect(kpis({ regions: ['Sul'], states: ['PE'] })).toEqual({
      centers: {
        total: 0,
        publicTotal: 0,
        byLegalNature: { PUBLICO: 0, PRIVADO: 0, FILANTROPICO: 0, MISTO: 0 },
      },
      professionals: { total: 0, withLattesOrOrcid: 0 },
      equipment: { units: 0, distinctModels: 0 },
      coverage: { states: 0, totalStates: 27, cities: 0 },
    });
  });
});
