import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import type { NapenDataset } from '@/domain/schemas/entities';
import type { UF } from '@/domain/schemas/enums';
import { ufInfo } from '@/domain/taxonomy/uf';

import { buildIndex } from './dataset-index';
import { computeKpis } from './kpis';
import { toCenterDetail } from './projections';

// Robustez: o motor não pode lançar com dados "sujos" (a planilha descarta linhas ruins, mas o
// índice não deve confiar nisso) nem com escopos que citam ids desconhecidos.

describe('buildIndex com dados sujos', () => {
  const dirty: NapenDataset = {
    ...structuredClone(miniDataset),
  };
  dirty.services = [
    ...dirty.services,
    {
      id: 'sx',
      centerId: 'c1',
      name: 'Serviço com condição fora da taxonomia',
      pillar: 'ASSISTENCIA',
      conditionIds: ['condicao-inexistente'],
      modalitiesUsed: [],
      accessTypes: [],
    },
  ];
  dirty.affiliations = [
    ...dirty.affiliations,
    { centerId: 'c1', professionalId: 'pessoa-fantasma', role: 'Pesquisador' },
  ];

  it('não lança: ignora vínculos para profissionais inexistentes e condições desconhecidas', () => {
    const index = buildIndex(dirty);
    // condição fora da taxonomia é descartada dos derivados (só ids conhecidos, na ordem da taxonomia)
    expect(index.derived.get('c1')?.conditionIds).toEqual(['avc', 'depressao-refrataria']);
    expect(index.centerHaystack.get('c1')).toContain('lana');
    expect(index.derived.get('c1')?.professions).toEqual(['Fisioterapeuta', 'Médico']);
  });
});

describe('computeKpis com ids desconhecidos no escopo', () => {
  it('ignora centros e equipamentos que não existem no índice', () => {
    const index = buildIndex(miniDataset);
    const kpis = computeKpis(index, {
      centerIds: ['c1', 'nao-existe'],
      professionalIds: ['p1', 'nao-existe'],
      equipmentIds: ['e1', 'nao-existe'],
    });
    expect(kpis.centers.total).toBe(2); // o total é o tamanho do escopo recebido
    expect(kpis.coverage.states).toBe(1); // só c1 contribui com UF
    expect(kpis.professionals.withLattesOrOrcid).toBe(1);
    expect(kpis.equipment.units).toBe(2);
  });
});

describe('toCenterDetail: desempate por nome dentro do mesmo papel', () => {
  it('dois Pesquisadores no mesmo centro saem em ordem alfabética pt-BR', () => {
    const ds = structuredClone(miniDataset);
    // c3 já tem Rafael Costa (Pesquisador); p7 "Juliana Rocha" entra também como Pesquisadora
    ds.affiliations.push({ centerId: 'c3', professionalId: 'p7', role: 'Pesquisador' });
    const team = toCenterDetail(buildIndex(ds), 'c3')?.team.map((t) => [t.role, t.fullName]);
    expect(team).toEqual([
      ['Coordenador', 'Beatriz Lima Andrade'],
      ['Pesquisador', 'Juliana Rocha Pereira'],
      ['Pesquisador', 'Rafael Costa Nogueira'],
    ]);
  });
});

describe('ufInfo', () => {
  it('lança para uma UF fora da tabela (impossível para um valor de UF, mas explícito)', () => {
    expect(() => ufInfo('XX' as UF)).toThrow(/UF desconhecida/);
  });
});
