import { describe, expect, it } from 'vitest';

import { CONDITIONS } from '@/domain/taxonomy/conditions';

import {
  isBlank,
  parseBoolean,
  parseConditionIds,
  parseDateTime,
  parseInstagram,
  parseInteger,
  parseList,
  parseModalities,
  parseNumber,
  parseUF,
  parseWebsite,
  enumParser,
} from './cell-parsers';

const ok = (value: unknown) => ({ ok: true, value });

describe('isBlank / parseList', () => {
  it('trata espaços como vazio', () => {
    expect(isBlank('  \t ')).toBe(true);
    expect(isBlank(' a ')).toBe(false);
  });

  it('separa por vírgula ou ponto e vírgula, apara e ignora itens vazios', () => {
    expect(parseList('tDCS, rTMS;  tACS ,, ')).toEqual(['tDCS', 'rTMS', 'tACS']);
    expect(parseList('')).toEqual([]);
  });
});

describe('parseBoolean', () => {
  it.each(['Sim', 'sim', 'S', 's', 'true', 'TRUE', '1', 'Verdadeiro'])('%s → true', (raw) => {
    expect(parseBoolean(raw)).toEqual(ok(true));
  });
  it.each(['Não', 'nao', 'N', 'false', 'FALSE', '0', 'Falso'])('%s → false', (raw) => {
    expect(parseBoolean(raw)).toEqual(ok(false));
  });
  it('"talvez" é inválido, com motivo', () => {
    const result = parseBoolean('talvez');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/Sim\/Não/);
  });
});

describe('parseNumber / parseInteger', () => {
  it('aceita vírgula decimal (G8) e ponto', () => {
    expect(parseNumber('-8,05')).toEqual(ok(-8.05));
    expect(parseNumber(' -8.05 ')).toEqual(ok(-8.05));
    expect(parseNumber('12')).toEqual(ok(12));
  });
  it('rejeita texto e notação científica', () => {
    expect(parseNumber('abc').ok).toBe(false);
    expect(parseNumber('1e3').ok).toBe(false);
    expect(parseNumber('1,2,3').ok).toBe(false);
  });
  it('inteiro: aceita "3" e "3,0"; rejeita fração', () => {
    expect(parseInteger('3')).toEqual(ok(3));
    expect(parseInteger('3,0')).toEqual(ok(3));
    expect(parseInteger('3,5').ok).toBe(false);
  });
});

describe('enumParser', () => {
  const parse = enumParser(
    ['A_B', 'C'] as const,
    { A_B: 'Rótulo Ação', C: 'Cê' },
    { apelido: 'C' },
  );
  it('aceita código, rótulo e apelido, sem acento nem caixa', () => {
    expect(parse('a_b')).toEqual(ok('A_B'));
    expect(parse('ROTULO acao')).toEqual(ok('A_B'));
    expect(parse('ce')).toEqual(ok('C'));
    expect(parse('Apelido')).toEqual(ok('C'));
  });
  it('valor desconhecido lista as opções aceitas', () => {
    const result = parse('zzz');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('Rótulo Ação');
  });
});

describe('parseModalities (G3)', () => {
  it('apelidos comuns: ETCC → tDCS, EMTr → rTMS, tVNS → taVNS', () => {
    expect(parseModalities('ETCC; EMTr')).toEqual(ok(['tDCS', 'rTMS']));
    expect(parseModalities('tVNS')).toEqual(ok(['taVNS']));
  });
  it('rótulos como "iTBS/cTBS" e "TMS Neuronavegada"', () => {
    expect(parseModalities('iTBS/cTBS, TMS Neuronavegada, HD-tDCS')).toEqual(
      ok(['iTBS_cTBS', 'Navigated_TMS', 'HD-tDCS']),
    );
  });
  it('remove repetidos preservando a ordem', () => {
    expect(parseModalities('tDCS, ETCC, rTMS')).toEqual(ok(['tDCS', 'rTMS']));
  });
  it('um item inválido invalida a célula e nomeia o item', () => {
    const result = parseModalities('tDCS, laser');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('laser');
  });
});

describe('parseConditionIds', () => {
  it('aceita id, rótulo e alias (taxonomia §5.2)', () => {
    expect(parseConditionIds('Acidente vascular cerebral, TOC')).toEqual(ok(['avc', 'toc']));
    expect(parseConditionIds('avc; Fibromialgia')).toEqual(ok(['avc', 'fibromialgia']));
  });
  it('todo rótulo e todo id da taxonomia é reconhecido', () => {
    for (const c of CONDITIONS) {
      expect(parseConditionIds(c.label)).toEqual(ok([c.id]));
      expect(parseConditionIds(c.id)).toEqual(ok([c.id]));
    }
  });
  it('condição desconhecida é inválida', () => {
    expect(parseConditionIds('mal de nada').ok).toBe(false);
  });
});

describe('parseUF', () => {
  it('sigla ou nome do estado', () => {
    expect(parseUF('pe')).toEqual(ok('PE'));
    expect(parseUF('São Paulo')).toEqual(ok('SP'));
  });
  it('"XX" é inválido (G4)', () => {
    expect(parseUF('XX').ok).toBe(false);
  });
});

describe('parseDateTime', () => {
  it('ISO em UTC passa sem alteração', () => {
    expect(parseDateTime('2026-10-01T12:00:00Z')).toEqual(ok('2026-10-01T12:00:00Z'));
  });
  it('ISO com deslocamento vira UTC', () => {
    expect(parseDateTime('2026-10-01T09:00:00-03:00')).toEqual(ok('2026-10-01T12:00:00.000Z'));
  });
  it('dd/mm/aaaa [hh:mm[:ss]] vale em horário de Brasília', () => {
    expect(parseDateTime('01/10/2026 09:30')).toEqual(ok('2026-10-01T12:30:00.000Z'));
    expect(parseDateTime('01/10/2026')).toEqual(ok('2026-10-01T03:00:00.000Z'));
  });
  it('data impossível é inválida', () => {
    expect(parseDateTime('31/02/2026').ok).toBe(false);
    expect(parseDateTime('ontem').ok).toBe(false);
  });
});

describe('parseWebsite / parseInstagram', () => {
  it('site sem esquema ganha https://', () => {
    expect(parseWebsite('lana.example.br')).toEqual(ok('https://lana.example.br'));
    expect(parseWebsite('http://x.example.br')).toEqual(ok('http://x.example.br'));
  });
  it('instagram sem @ ganha @; URL do perfil é reduzida ao usuário', () => {
    expect(parseInstagram('neurosp')).toEqual(ok('@neurosp'));
    expect(parseInstagram('@neurosp')).toEqual(ok('@neurosp'));
    expect(parseInstagram('https://www.instagram.com/neurosp/')).toEqual(ok('@neurosp'));
  });
});
