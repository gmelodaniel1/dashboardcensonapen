import { describe, expect, it } from 'vitest';

import { formatDate, formatDateTime, formatNumber, formatPercent, pluralize } from './format';

describe('formatNumber', () => {
  it('usa o separador de milhar pt-BR', () => {
    expect(formatNumber(1234)).toBe('1.234');
    expect(formatNumber(1234567)).toBe('1.234.567');
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(12)).toBe('12');
  });

  it('valores inválidos viram "—"', () => {
    expect(formatNumber(Number.NaN)).toBe('—');
    expect(formatNumber(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('formatPercent', () => {
  it('formata a fração sem casas decimais', () => {
    expect(formatPercent(0.333)).toBe('33%');
    expect(formatPercent(0.5)).toBe('50%');
    expect(formatPercent(1)).toBe('100%');
    expect(formatPercent(0)).toBe('0%');
  });

  it('NaN e infinito viram "—" (ex.: total 0 nos KPIs)', () => {
    expect(formatPercent(Number.NaN)).toBe('—');
    expect(formatPercent(1 / 0)).toBe('—');
  });
});

describe('formatDate', () => {
  it('formata ISO como dd/mm/aaaa (UTC, estável entre fusos)', () => {
    expect(formatDate('2026-11-12T23:30:00Z')).toBe('12/11/2026');
    expect(formatDate('2026-01-05T00:00:00Z')).toBe('05/01/2026');
  });

  it('data inválida vira "—"', () => {
    expect(formatDate('ontem')).toBe('—');
  });
});

describe('pluralize', () => {
  it('singular só para 1; plural padrão acrescenta "s"', () => {
    expect(pluralize(1, 'centro')).toBe('1 centro');
    expect(pluralize(12, 'centro')).toBe('12 centros');
    expect(pluralize(0, 'centro')).toBe('0 centros');
  });

  it('aceita plural irregular e formata o número', () => {
    expect(pluralize(1234, 'unidade')).toBe('1.234 unidades');
    expect(pluralize(2, 'cidadão', 'cidadãos')).toBe('2 cidadãos');
    expect(pluralize(3, 'município', 'municípios')).toBe('3 municípios');
  });
});

describe('formatDateTime', () => {
  it('formata como dd/mm hh:mm em UTC', () => {
    expect(formatDateTime('2026-11-12T15:05:00Z')).toBe('12/11 15:05');
    expect(formatDateTime('2026-01-05T00:00:00Z')).toBe('05/01 00:00');
  });

  it('data inválida vira "—"', () => {
    expect(formatDateTime('x')).toBe('—');
  });
});
