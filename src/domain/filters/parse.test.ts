import { describe, expect, it } from 'vitest';

import type { DashboardFilters } from '../schemas/filters';
import {
  countActiveFilters,
  isEmptyFilters,
  parseDashboardView,
  parseDirectoryQuery,
  parseFilters,
  serializeFilters,
} from './parse';

const qs = (s: string) => new URLSearchParams(s);

describe('parseFilters: valores inválidos são descartados em silêncio', () => {
  it('states=PE,XX → só PE', () => {
    expect(parseFilters(qs('states=PE,XX'))).toEqual({ states: ['PE'] });
  });

  it('states=XX → sem a chave', () => {
    const f = parseFilters(qs('states=XX'));
    expect(f).toEqual({});
    expect('states' in f).toBe(false);
  });

  it('chave repetida: ordem do enum e sem duplicatas', () => {
    expect(parseFilters(qs('states=SP&states=PE&states=PE'))).toEqual({ states: ['PE', 'SP'] });
  });

  it('CSV com espaços e vazios', () => {
    expect(parseFilters(qs('states=%20SP%20,,PE,'))).toEqual({ states: ['PE', 'SP'] });
  });

  it('conditions: mantém só ids da taxonomia, na ordem da taxonomia', () => {
    expect(parseFilters(qs('conditions=avc,inexistente'))).toEqual({ conditions: ['avc'] });
    expect(parseFilters(qs('conditions=tdah,avc'))).toEqual({ conditions: ['avc', 'tdah'] });
  });

  it('valores de enum com acento e espaço (profession, region)', () => {
    expect(parseFilters(qs('professions=Terapeuta%20Ocupacional,Médico'))).toEqual({
      professions: ['Médico', 'Terapeuta Ocupacional'],
    });
    expect(parseFilters(qs('regions=Centro-Oeste,Norte'))).toEqual({
      regions: ['Norte', 'Centro-Oeste'],
    });
  });

  it('todas as facetas de array são reconhecidas', () => {
    const f = parseFilters(
      qs(
        'regions=Sul&states=PE&types=HOSPITAL&natures=PUBLICO&pillars=ENSINO' +
          '&modalities=rTMS&conditions=avc&access=SUS_GRATUITO&professions=Médico',
      ),
    );
    expect(f).toEqual({
      regions: ['Sul'],
      states: ['PE'],
      types: ['HOSPITAL'],
      natures: ['PUBLICO'],
      pillars: ['ENSINO'],
      modalities: ['rTMS'],
      conditions: ['avc'],
      access: ['SUS_GRATUITO'],
      professions: ['Médico'],
    });
  });

  it('ignora params desconhecidos', () => {
    expect(parseFilters(qs('foo=bar&states=PE'))).toEqual({ states: ['PE'] });
  });
});

describe('parseFilters: q', () => {
  it('q com 1 caractere ou só espaços vira undefined', () => {
    expect(parseFilters(qs('q=%20a%20')).q).toBeUndefined();
    expect(parseFilters(qs('q=%20%20%20')).q).toBeUndefined();
    expect(parseFilters(qs('q=a')).q).toBeUndefined();
  });

  it('q só com pontuação (menos de 2 caracteres normalizados) vira undefined', () => {
    expect(parseFilters(qs('q=!!!')).q).toBeUndefined();
  });

  it('q válido mantém o texto (aparado) e acentos', () => {
    expect(parseFilters(qs('q=%20S%C3%A3o%20Paulo%20')).q).toBe('São Paulo');
  });

  it('q com 150 caracteres é truncado em 100', () => {
    const f = parseFilters(qs(`q=${'a'.repeat(150)}`));
    expect(f.q).toHaveLength(100);
  });

  it('q com caracteres de regex é preservado como texto', () => {
    expect(parseFilters(qs('q=(.*)ufpe')).q).toBe('(.*)ufpe');
  });
});

describe('parseFilters: verified', () => {
  it('verified=1 → true; 0, abc, vazio → undefined', () => {
    expect(parseFilters(qs('verified=1')).verified).toBe(true);
    expect(parseFilters(qs('verified=0')).verified).toBeUndefined();
    expect(parseFilters(qs('verified=abc')).verified).toBeUndefined();
    expect(parseFilters(qs('verified=')).verified).toBeUndefined();
  });
});

describe('parseFilters: formatos de entrada', () => {
  it('aceita Record com string, string[] e undefined (como o searchParams do Next)', () => {
    expect(
      parseFilters({ states: ['SP', 'PE'], types: 'HOSPITAL,PRIVATE_CLINIC', q: undefined }),
    ).toEqual({ states: ['PE', 'SP'], types: ['PRIVATE_CLINIC', 'HOSPITAL'] });
  });

  it('nunca lança, para qualquer entrada', () => {
    const weird: unknown[] = [
      undefined,
      null,
      {},
      new URLSearchParams(),
      { states: [] },
      { states: [undefined, 'PE'] },
      { q: 'x'.repeat(100_000) },
      { states: ','.repeat(10_000) },
      { __proto__: { states: 'PE' } },
      qs('states=%E0%A4%A'),
      { verified: ['1', '0'] },
    ];
    for (const input of weird) {
      expect(() => parseFilters(input as never)).not.toThrow();
    }
  });
});

describe('serializeFilters', () => {
  const samples: DashboardFilters[] = [
    {},
    { states: ['PE', 'SP'] },
    { q: 'ufpe', verified: true },
    { regions: ['Norte', 'Sul'], types: ['HOSPITAL'], conditions: ['avc', 'tdah'] },
    {
      professions: ['Médico', 'Terapeuta Ocupacional'],
      modalities: ['rTMS', 'iTBS_cTBS'],
      access: ['SUS_GRATUITO'],
      natures: ['PUBLICO', 'FILANTROPICO'],
      pillars: ['PESQUISA'],
      q: 'São Paulo',
    },
  ];

  it.each(samples.map((f, i) => [i, f] as const))('round-trip %s', (_i, f) => {
    const parsed = parseFilters(serializeFilters(f));
    expect(parsed).toEqual(f);
  });

  it('usa CSV, omite filtros vazios e escreve verified=1', () => {
    const params = serializeFilters({ states: ['PE', 'SP'], q: 'ufpe', verified: true });
    expect(params.get('states')).toBe('PE,SP');
    expect(params.get('q')).toBe('ufpe');
    expect(params.get('verified')).toBe('1');
    expect(serializeFilters({}).toString()).toBe('');
  });
});

describe('countActiveFilters / isEmptyFilters', () => {
  it('conta 1 por faceta ativa; q e verified contam 1 cada', () => {
    expect(countActiveFilters({ states: ['PE', 'SP'], q: 'ufpe', verified: true })).toBe(3);
    expect(countActiveFilters({})).toBe(0);
    expect(countActiveFilters({ regions: ['Sul'], types: ['HOSPITAL', 'PRIVATE_CLINIC'] })).toBe(2);
  });

  it('array vazio e verified=false não contam', () => {
    expect(countActiveFilters({ states: [], verified: false })).toBe(0);
    expect(isEmptyFilters({ states: [], verified: false })).toBe(true);
  });

  it('isEmptyFilters', () => {
    expect(isEmptyFilters({})).toBe(true);
    expect(isEmptyFilters({ q: 'ufpe' })).toBe(false);
  });
});

describe('parseDirectoryQuery', () => {
  it('padrões: centers, página 1, 20 por página', () => {
    expect(parseDirectoryQuery(qs(''))).toEqual({
      tab: 'centers',
      page: 1,
      pageSize: 20,
      sort: undefined,
    });
  });

  it('tab inválida → centers; tabs válidas passam', () => {
    expect(parseDirectoryQuery(qs('tab=xyz')).tab).toBe('centers');
    expect(parseDirectoryQuery(qs('tab=professionals')).tab).toBe('professionals');
    expect(parseDirectoryQuery(qs('tab=equipments')).tab).toBe('equipments');
  });

  it('page: 0, negativo e lixo → 1; valor alto é mantido', () => {
    expect(parseDirectoryQuery(qs('page=0')).page).toBe(1);
    expect(parseDirectoryQuery(qs('page=-3')).page).toBe(1);
    expect(parseDirectoryQuery(qs('page=abc')).page).toBe(1);
    expect(parseDirectoryQuery(qs('page=2.7')).page).toBe(2);
    expect(parseDirectoryQuery(qs('page=7')).page).toBe(7);
  });

  it('pageSize: clamp em 1..100; lixo → 20', () => {
    expect(parseDirectoryQuery(qs('pageSize=500')).pageSize).toBe(100);
    expect(parseDirectoryQuery(qs('pageSize=0')).pageSize).toBe(1);
    expect(parseDirectoryQuery(qs('pageSize=50')).pageSize).toBe(50);
    expect(parseDirectoryQuery(qs('pageSize=abc')).pageSize).toBe(20);
  });

  it('sort é repassado (a whitelist é aplicada em parseSort, T18)', () => {
    expect(parseDirectoryQuery(qs('sort=name:desc')).sort).toBe('name:desc');
    expect(parseDirectoryQuery(qs('sort=')).sort).toBeUndefined();
  });

  it('aceita Record e nunca lança', () => {
    expect(parseDirectoryQuery({ page: ['3', '4'], tab: 'professionals' })).toMatchObject({
      page: 3,
      tab: 'professionals',
    });
    expect(() => parseDirectoryQuery(undefined as never)).not.toThrow();
  });
});

describe('parseDashboardView', () => {
  it('ausente ou inválido → "mapa"', () => {
    expect(parseDashboardView(qs(''))).toBe('mapa');
    expect(parseDashboardView(qs('view=lixo'))).toBe('mapa');
    expect(parseDashboardView(undefined as never)).toBe('mapa');
  });

  it('aceita cada aba válida', () => {
    expect(parseDashboardView(qs('view=mapa'))).toBe('mapa');
    expect(parseDashboardView(qs('view=estatisticas'))).toBe('estatisticas');
    expect(parseDashboardView(qs('view=sobre'))).toBe('sobre');
    expect(parseDashboardView(qs('view=metodologia'))).toBe('metodologia');
  });
});
