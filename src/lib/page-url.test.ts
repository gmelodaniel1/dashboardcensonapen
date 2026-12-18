import { describe, expect, it } from 'vitest';

import { withCorrectedPage } from './page-url';

describe('withCorrectedPage', () => {
  it('troca a página mantendo os demais params (inclusive chaves repetidas)', () => {
    expect(withCorrectedPage({ states: 'PE,SP', page: '999', tab: 'professionals' }, 4)).toBe(
      'states=PE%2CSP&tab=professionals&page=4',
    );
    expect(withCorrectedPage({ q: ['a', 'b'], page: '9' }, 2)).toBe('q=a&q=b&page=2');
  });

  it('página 1 remove o param', () => {
    expect(withCorrectedPage({ page: '999', types: 'HOSPITAL' }, 1)).toBe('types=HOSPITAL');
  });

  it('ignora valores indefinidos e funciona sem params', () => {
    expect(withCorrectedPage({ states: undefined, page: '5' }, 1)).toBe('');
  });
});
