import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../test/fixtures/mini-dataset';
import type { DashboardFilters } from '@/domain/schemas/filters';

import { buildIndex } from './dataset-index';
import {
  centerMatches,
  centerMatchesOwnSearch,
  filterCenters,
  professionalMatchesSearch,
} from './filter-centers';
import { tokenize } from './normalize';

const index = buildIndex(miniDataset);
const run = (filters: DashboardFilters) => filterCenters(index, filters);

// Centros do mini-dataset: c1 PE LANA · c2 SP clínica · c3 SP hospital (Campinas) · c4 RS
// c5 BA hub · c6 DF sem serviços · c7 TO · c8 PR · c9 PE clínica

describe('filtros independentes no nível do centro (SPEC §7.1)', () => {
  const cases: [string, DashboardFilters, string[]][] = [
    ['F1: sem filtros → todos', {}, ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']],
    [
      'F2: states=[PE,SP] (OU dentro da faceta)',
      { states: ['PE', 'SP'] },
      ['c1', 'c2', 'c3', 'c9'],
    ],
    [
      'F3: states=[PE] + types=[PRIVATE_CLINIC] (E entre facetas)',
      { states: ['PE'], types: ['PRIVATE_CLINIC'] },
      ['c9'],
    ],
    ['F4: regions=[Sul] + states=[PE] → vazio', { regions: ['Sul'], states: ['PE'] }, []],
    ['F10: professions=[Médico]', { professions: ['Médico'] }, ['c1', 'c2', 'c7']],
    [
      'F11: pillars=[ENSINO] (declarado em c1, via serviço em c3)',
      { pillars: ['ENSINO'] },
      ['c1', 'c3'],
    ],
    ['F12: verified=true', { verified: true }, ['c1', 'c3', 'c4', 'c6', 'c8']],
    ['regions=[Sudeste]', { regions: ['Sudeste'] }, ['c2', 'c3']],
    ['natures=[FILANTROPICO]', { natures: ['FILANTROPICO'] }, ['c3']],
    ['types=[INNOVATION_HUB]', { types: ['INNOVATION_HUB'] }, ['c5']],
    ['pillars=[INOVACAO]', { pillars: ['INOVACAO'] }, ['c5']],
  ];
  it.each(cases)('%s', (_name, filters, expected) => {
    expect(run(filters)).toEqual(expected);
  });

  it('filtros vazios (arrays vazios, verified=false) são inativos', () => {
    expect(run({ states: [], types: [], verified: false })).toHaveLength(9);
  });

  it('devolve os ids na ordem do dataset', () => {
    expect(run({ states: ['SP', 'PE'] })).toEqual(['c1', 'c2', 'c3', 'c9']);
  });
});

describe('grupo correlacionado por serviço (SPEC §7.2)', () => {
  it('F5: só modalities=[rTMS] usa o derivado: inclui o centro com rTMS só em equipamento (c4)', () => {
    expect(run({ modalities: ['rTMS'] })).toEqual(['c1', 'c2', 'c3', 'c4', 'c9']);
  });

  it('F6: rTMS + SUS NÃO traz c1 (rTMS só em pesquisa; SUS é de outro serviço)', () => {
    expect(run({ modalities: ['rTMS'], access: ['SUS_GRATUITO'] })).toEqual(['c3']);
  });

  it('F7: o centro com serviço rTMS + SUS (c3) aparece', () => {
    expect(run({ modalities: ['rTMS'], access: ['SUS_GRATUITO'] })).toContain('c3');
  });

  it('F8: parkinson + PARTICULAR exige o MESMO serviço (c9 tem os dois, mas em serviços distintos)', () => {
    expect(run({ conditions: ['parkinson'], access: ['PARTICULAR'] })).toEqual(['c2']);
    expect(run({ conditions: ['parkinson'] })).toEqual(['c2', 'c9']);
    expect(run({ access: ['PARTICULAR'] })).toContain('c9');
  });

  it('modalities + conditions (sem access) também correlaciona por serviço', () => {
    expect(run({ modalities: ['rTMS'], conditions: ['depressao-refrataria'] })).toEqual([
      'c1',
      'c2',
      'c3',
    ]);
    expect(run({ modalities: ['rTMS'], conditions: ['parkinson'] })).toEqual([]);
  });

  it('F9: equipamento com quantity 0 não conta como modalidade do centro', () => {
    expect(run({ modalities: ['iTBS_cTBS'] })).toEqual([]);
  });

  it('serviço sem accessTypes nunca passa no filtro de acesso; centro sem serviços também não', () => {
    const matched = run({
      access: ['SUS_GRATUITO', 'PESQUISA_VOLUNTARIOS', 'PARTICULAR', 'CONVENIO'],
    });
    expect(matched).not.toContain('c5'); // hub só com serviço sem accessTypes
    expect(matched).not.toContain('c6'); // sem serviços
  });

  it('OU dentro da faceta: modalities=[rTMS,FES] une os centros', () => {
    expect(run({ modalities: ['FES'] })).toEqual(['c6']);
    expect(run({ modalities: ['rTMS', 'FES'] })).toEqual(['c1', 'c2', 'c3', 'c4', 'c6', 'c9']);
  });
});

describe('busca (SPEC §7.4)', () => {
  it('S1: "sao paulo" casa "São Paulo" sem diferenciar acento (cidade e UF)', () => {
    expect(run({ q: 'sao paulo' })).toEqual(['c2', 'c3']);
    expect(run({ q: 'SÃO PAULO' })).toEqual(['c2', 'c3']);
  });

  it('S2: "LANA" casa pela sigla', () => {
    expect(run({ q: 'LANA' })).toContain('c1');
    expect(run({ q: 'LANA' })).not.toContain('c2');
  });

  it('S3: "silva" traz os centros com algum Silva (c1, c2, c9)', () => {
    expect(run({ q: 'silva' })).toEqual(['c1', 'c2', 'c9']);
  });

  it('S4: "ufpe" casa pela sigla da instituição', () => {
    expect(run({ q: 'ufpe' })).toEqual(['c1']);
  });

  it('S5: "acidente vascular" casa pelo alias da condição avc', () => {
    expect(run({ q: 'acidente vascular' })).toEqual(['c1']);
  });

  it('S6: "a" (1 caractere) deixa a busca inativa', () => {
    expect(run({ q: 'a' })).toHaveLength(9);
    expect(run({ q: '   ' })).toHaveLength(9);
  });

  it('S7: "silva recife" (tokens entre pessoa e centro) não casa — limitação documentada', () => {
    expect(run({ q: 'silva recife' })).toEqual([]);
  });

  it('todos os tokens precisam casar (E)', () => {
    expect(run({ q: 'clinica esperanca' })).toEqual(['c9']);
  });

  it('busca combina com os demais filtros (E)', () => {
    expect(run({ q: 'silva', states: ['SP'] })).toEqual(['c2']);
  });

  it('centerMatchesOwnSearch e professionalMatchesSearch', () => {
    expect(centerMatchesOwnSearch(index, 'c1', tokenize('ufpe lana'))).toBe(true);
    expect(centerMatchesOwnSearch(index, 'c2', tokenize('ufpe'))).toBe(false);
    expect(centerMatchesOwnSearch(index, 'c1', tokenize('pernambuco lana'))).toBe(true);
    expect(professionalMatchesSearch(index, 'p2', tokenize('silva'))).toBe(true);
    expect(professionalMatchesSearch(index, 'p1', tokenize('silva'))).toBe(false);
    expect(centerMatchesOwnSearch(index, 'c1', [])).toBe(true);
  });
});

describe('opção exclude (usada pelas facetas, T16)', () => {
  it('exclude: "states" com states=[PE] + types=[X] é igual ao filtro só com types=[X]', () => {
    const withExclude = filterCenters(
      index,
      { states: ['PE'], types: ['PUBLIC_ACADEMIC'] },
      { exclude: 'states' },
    );
    expect(withExclude).toEqual(run({ types: ['PUBLIC_ACADEMIC'] }));
    expect(withExclude).toEqual(['c1', 'c4', 'c8']);
  });

  it('exclude: "access" com modalities=[rTMS] + access=[SUS] cai na regra "só modalities" (derivado)', () => {
    const f: DashboardFilters = { modalities: ['rTMS'], access: ['SUS_GRATUITO'] };
    expect(filterCenters(index, f, { exclude: 'access' })).toEqual(run({ modalities: ['rTMS'] }));
    expect(filterCenters(index, f, { exclude: 'access' })).toContain('c4'); // rTMS só em equipamento
  });

  it('exclude: "modalities" mantém a correlação entre conditions e access', () => {
    const f: DashboardFilters = {
      modalities: ['FES'],
      conditions: ['parkinson'],
      access: ['PARTICULAR'],
    };
    expect(filterCenters(index, f, { exclude: 'modalities' })).toEqual(['c2']);
  });

  it('exclude: "verified" e "professions" removem só aquele predicado', () => {
    expect(
      filterCenters(index, { verified: true, states: ['PE'] }, { exclude: 'verified' }),
    ).toEqual(['c1', 'c9']);
    expect(
      filterCenters(
        index,
        { professions: ['Engenheiro'], states: ['SP'] },
        { exclude: 'professions' },
      ),
    ).toEqual(['c2', 'c3']);
  });

  it('exclude não afeta a busca (q)', () => {
    expect(filterCenters(index, { q: 'silva', states: ['SP'] }, { exclude: 'states' })).toEqual([
      'c1',
      'c2',
      'c9',
    ]);
  });

  it('centerMatches decide um centro isolado', () => {
    expect(centerMatches(index, 'c3', { modalities: ['rTMS'], access: ['SUS_GRATUITO'] })).toBe(
      true,
    );
    expect(centerMatches(index, 'c1', { modalities: ['rTMS'], access: ['SUS_GRATUITO'] })).toBe(
      false,
    );
    expect(centerMatches(index, 'inexistente', {})).toBe(false);
  });
});
