import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import type { DashboardFilters } from '@/domain/schemas/filters';

import { computeCharts } from './charts';
import { buildIndex } from './dataset-index';
import { computeScope } from './scope';

const index = buildIndex(miniDataset);
const charts = (f: DashboardFilters) => computeCharts(index, computeScope(index, f));

describe('computeCharts', () => {
  it('byRegion sempre tem 5 itens, na ordem N, NE, CO, SE, S', () => {
    const r = charts({}).byRegion;
    expect(r.map((x) => x.region)).toEqual(['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul']);
  });

  it('byRegion: contagens por região do mini-dataset', () => {
    const r = Object.fromEntries(charts({}).byRegion.map((x) => [x.region, x.count]));
    expect(r).toEqual({ Norte: 1, Nordeste: 3, 'Centro-Oeste': 1, Sudeste: 2, Sul: 2 });
  });

  it('byRegion com escopo vazio: 5 itens zerados', () => {
    const r = charts({ regions: ['Sul'], states: ['PE'] }).byRegion;
    expect(r).toHaveLength(5);
    expect(r.every((x) => x.count === 0)).toBe(true);
  });

  it('byState só tem count > 0, em ordem decrescente, com empate em ordem alfabética', () => {
    expect(charts({}).byState).toEqual([
      { uf: 'PE', count: 2 },
      { uf: 'SP', count: 2 },
      { uf: 'BA', count: 1 },
      { uf: 'DF', count: 1 },
      { uf: 'PR', count: 1 },
      { uf: 'RS', count: 1 },
      { uf: 'TO', count: 1 },
    ]);
  });

  it('modalityRanking: decrescente por centros; units soma só os equipamentos de E*; sem modalidades vazias', () => {
    expect(charts({}).modalityRanking).toEqual([
      { modality: 'tDCS', centers: 7, units: 7 },
      { modality: 'rTMS', centers: 5, units: 3 },
      { modality: 'tACS', centers: 2, units: 1 },
      { modality: 'FES', centers: 1, units: 1 },
      { modality: 'Neurofeedback_EEG', centers: 1, units: 1 },
    ]);
    // iTBS_cTBS: só equipamento com quantity 0 → fora
    expect(charts({}).modalityRanking.some((m) => m.modality === 'iTBS_cTBS')).toBe(false);
  });

  it('modalityRanking: com modalities=[rTMS], units só conta E* (equipamentos rTMS)', () => {
    const rtms = charts({ modalities: ['rTMS'] }).modalityRanking.find(
      (m) => m.modality === 'rTMS',
    );
    expect(rtms).toEqual({ modality: 'rTMS', centers: 5, units: 3 });
    // tDCS: os centros de C* ainda usam tDCS, mas nenhum equipamento tDCS está em E*
    const tdcs = charts({ modalities: ['rTMS'] }).modalityRanking.find(
      (m) => m.modality === 'tDCS',
    );
    expect(tdcs?.units).toBe(0);
  });

  it('byPillar tem os 5 pilares em ordem fixa (derivados: declarados ∪ serviços)', () => {
    expect(charts({}).byPillar).toEqual([
      { pillar: 'ASSISTENCIA', count: 7 },
      { pillar: 'PESQUISA', count: 3 },
      { pillar: 'ENSINO', count: 2 },
      { pillar: 'EXTENSAO', count: 0 },
      { pillar: 'INOVACAO', count: 1 },
    ]);
  });

  it('byAccess conta centros com pelo menos 1 serviço daquele acesso; centro sem serviços não conta', () => {
    expect(charts({}).byAccess).toEqual([
      { access: 'SUS_GRATUITO', count: 4 },
      { access: 'PESQUISA_VOLUNTARIOS', count: 2 },
      { access: 'PARTICULAR', count: 3 },
      { access: 'CONVENIO', count: 3 },
      { access: 'FILANTROPICO_GRATUITO', count: 0 },
    ]);
  });

  it('respeita o escopo: states=[SP]', () => {
    const c = charts({ states: ['SP'] });
    expect(c.byState).toEqual([{ uf: 'SP', count: 2 }]);
    expect(c.byAccess.find((a) => a.access === 'SUS_GRATUITO')?.count).toBe(1); // c3
  });
});
