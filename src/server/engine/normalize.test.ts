import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { normalize, tokenize } from './normalize';
import { matchesAllTokens } from './search';

describe('normalize', () => {
  it('remove acentos, pontuação e espaços repetidos', () => {
    expect(normalize('São  Paulo!')).toBe('sao paulo');
    expect(normalize('ÁÉÍÕÇ')).toBe('aeioc');
  });
});

describe('tokenize', () => {
  it('descarta tokens com menos de 2 caracteres', () => {
    expect(tokenize('a  UFPE  b')).toEqual(['ufpe']);
  });

  it('caracteres de regex não geram tokens nem lançam erro', () => {
    expect(tokenize('(.*)')).toEqual([]);
    expect(() => tokenize('[a-z](?<x')).not.toThrow();
  });

  it('separa por espaço e normaliza acentos', () => {
    expect(tokenize('São  Paulo')).toEqual(['sao', 'paulo']);
    expect(tokenize('')).toEqual([]);
  });
});

describe('matchesAllTokens', () => {
  it('exige que TODO token seja substring do haystack', () => {
    expect(matchesAllTokens('lab neuro ufpe recife', ['ufpe', 'rec'])).toBe(true);
    expect(matchesAllTokens('lab neuro ufpe recife', ['ufpe', 'sp'])).toBe(false);
  });

  it('com tokens vazios devolve true (busca inativa é tratada pelo chamador)', () => {
    expect(matchesAllTokens('qualquer', [])).toBe(true);
  });

  it('casa por substring, não só por palavra inteira', () => {
    expect(matchesAllTokens('universidade federal', ['federal'])).toBe(true);
    expect(matchesAllTokens('universidade federal', ['ersid'])).toBe(true);
  });
});

describe('segurança da busca', () => {
  it('nenhum arquivo do engine constrói RegExp a partir de texto (sem `new RegExp`/`RegExp(`)', () => {
    const dir = join(process.cwd(), 'src/server/engine');
    const offenders = readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
      .filter((f) => /\bRegExp\s*\(/.test(readFileSync(join(dir, f), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
