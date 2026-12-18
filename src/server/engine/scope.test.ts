import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';

import { buildIndex } from './dataset-index';
import { computeScope } from './scope';

const index = buildIndex(miniDataset);
const scope = (filters: Parameters<typeof computeScope>[1]) => computeScope(index, filters);

describe('computeScope: P* (profissionais)', () => {
  it('F10: professions=[Médico] → P* só tem médicos (e C* só centros com médico)', () => {
    const s = scope({ professions: ['Médico'] });
    expect(s.centerIds).toEqual(['c1', 'c2', 'c7']);
    expect(s.professionalIds).toEqual(['p1', 'p4', 'p10']);
    for (const id of s.professionalIds) {
      expect(index.professionals.get(id)?.profession).toBe('Médico');
    }
  });

  it('S3: q="silva" → C* tem os 3 centros, mas P* só os Silvas (não os colegas)', () => {
    const s = scope({ q: 'silva' });
    expect(s.centerIds).toEqual(['c1', 'c2', 'c9']);
    expect(s.professionalIds).toEqual(['p2', 'p3']);
  });

  it('S4: q="ufpe" → P* é todo mundo dos centros da UFPE', () => {
    const s = scope({ q: 'ufpe' });
    expect(s.centerIds).toEqual(['c1']);
    expect(s.professionalIds).toEqual(['p1', 'p2', 'p12']);
  });

  it('K1 (pré-condição): o Silva em 2 centros de C* aparece uma única vez em P*', () => {
    const s = scope({ states: ['PE', 'SP'] });
    expect(s.centerIds).toContain('c1');
    expect(s.centerIds).toContain('c2');
    expect(s.professionalIds.filter((id) => id === 'p2')).toHaveLength(1);
    expect(new Set(s.professionalIds).size).toBe(s.professionalIds.length);
  });

  it('um profissional com vínculo fora de C* ainda entra em P* se tiver vínculo em C*', () => {
    const s = scope({ states: ['SP'] }); // p2 atua em c2 (SP) e c1 (PE)
    expect(s.professionalIds).toContain('p2');
    expect(s.professionalIds).not.toContain('p1');
  });

  it('sem filtros: todos os profissionais, na ordem do dataset', () => {
    expect(scope({}).professionalIds).toEqual(miniDataset.professionals.map((p) => p.id));
  });

  it('profissão + busca por centro combinam (E): médicos dos centros da UFPE', () => {
    expect(scope({ q: 'ufpe', professions: ['Médico'] }).professionalIds).toEqual(['p1']);
  });
});

describe('computeScope: E* (equipamentos)', () => {
  it('modalities=[rTMS] → só equipamentos com rTMS dos centros em C*', () => {
    const s = scope({ modalities: ['rTMS'] });
    expect(s.centerIds).toEqual(['c1', 'c2', 'c3', 'c4', 'c9']);
    expect(s.equipmentIds).toEqual(['e2', 'e3', 'e5']);
  });

  it('sem filtro de modalidade: todos os equipamentos de C*, inclusive quantity 0', () => {
    const s = scope({ states: ['SP'] });
    expect(s.equipmentIds).toEqual(['e3', 'e4']); // e4 tem quantity 0
  });

  it('equipamento multimodal entra se ALGUMA modalidade casa', () => {
    expect(scope({ modalities: ['tACS'] }).equipmentIds).toEqual(['e9']);
  });

  it('F9: equipamento com quantity 0 entra em E* sem filtro de modalidade, mas o centro não casa a modalidade', () => {
    expect(scope({ modalities: ['iTBS_cTBS'] })).toEqual({
      centerIds: [],
      professionalIds: [],
      equipmentIds: [],
    });
  });
});

describe('computeScope: bordas', () => {
  it('C* vazio faz P* e E* ficarem vazios', () => {
    const s = scope({ regions: ['Sul'], states: ['PE'] });
    expect(s).toEqual({ centerIds: [], professionalIds: [], equipmentIds: [] });
  });

  it('o resultado é consistente com filterCenters (F1: tudo)', () => {
    const s = scope({});
    expect(s.centerIds).toHaveLength(9);
    expect(s.equipmentIds).toHaveLength(miniDataset.equipments.length);
  });
});
