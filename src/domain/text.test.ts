import { describe, expect, it } from 'vitest';

import { normalizeText } from './text';

describe('normalizeText', () => {
  it('remove acentos, pontuação e colapsa espaços', () => {
    expect(normalizeText('São  Paulo!')).toBe('sao paulo');
    expect(normalizeText('ÁÉÍÕÇ')).toBe('aeioc');
  });

  it("trata hífen e apóstrofo como separador ('Santa Bárbara d'Oeste')", () => {
    expect(normalizeText("Santa Bárbara d'Oeste")).toBe('santa barbara d oeste');
    expect(normalizeText('Centro-Oeste')).toBe('centro oeste');
  });

  it('é idempotente e devolve string vazia para só símbolos', () => {
    const once = normalizeText('  Ação!  ');
    expect(normalizeText(once)).toBe(once);
    expect(normalizeText('(.*)')).toBe('');
  });
});
