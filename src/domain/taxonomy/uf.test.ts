import { describe, expect, it } from 'vitest';

import { MacroRegion, UF } from '../schemas/enums';
import { regionOf, UF_TABLE, ufByIbgeCode, ufsOf } from './uf';

describe('UF_TABLE', () => {
  it('tem exatamente as 27 UFs do enum, na mesma ordem', () => {
    expect(UF_TABLE).toHaveLength(27);
    expect(UF_TABLE.map((u) => u.code)).toEqual([...UF.options]);
  });

  it('distribui as UFs pelas regiões do IBGE (N=7, NE=9, CO=4, SE=4, S=3)', () => {
    const count = (region: string) => UF_TABLE.filter((u) => u.region === region).length;
    expect(count('Norte')).toBe(7);
    expect(count('Nordeste')).toBe(9);
    expect(count('Centro-Oeste')).toBe(4);
    expect(count('Sudeste')).toBe(4);
    expect(count('Sul')).toBe(3);
  });

  it('tem 27 códigos IBGE únicos e nomes não vazios', () => {
    expect(new Set(UF_TABLE.map((u) => u.ibgeCode)).size).toBe(27);
    expect(UF_TABLE.every((u) => u.name.length > 0)).toBe(true);
  });

  it('marca como callout exatamente RN, PB, PE, AL, SE, ES, RJ e DF', () => {
    const callouts = UF_TABLE.filter((u) => u.callout).map((u) => u.code);
    expect([...callouts].sort()).toEqual(['AL', 'DF', 'ES', 'PB', 'PE', 'RJ', 'RN', 'SE']);
  });
});

describe('regionOf', () => {
  it('devolve a macrorregião da UF', () => {
    expect(regionOf('PE')).toBe('Nordeste');
    expect(regionOf('DF')).toBe('Centro-Oeste');
    expect(regionOf('TO')).toBe('Norte');
    expect(regionOf('SP')).toBe('Sudeste');
    expect(regionOf('RS')).toBe('Sul');
  });
});

describe('ufsOf', () => {
  it('lista as UFs da região na ordem do enum', () => {
    expect(ufsOf('Sul')).toEqual(['PR', 'RS', 'SC']);
  });

  it('a soma das 5 regiões é 27, sem repetição', () => {
    const all = MacroRegion.options.flatMap((r) => ufsOf(r));
    expect(all).toHaveLength(27);
    expect(new Set(all).size).toBe(27);
  });
});

describe('ufByIbgeCode', () => {
  it('resolve o código numérico da UF', () => {
    expect(ufByIbgeCode(26)).toBe('PE');
    expect(ufByIbgeCode(35)).toBe('SP');
    expect(ufByIbgeCode(53)).toBe('DF');
  });

  it('devolve undefined para código inexistente', () => {
    expect(ufByIbgeCode(99)).toBeUndefined();
    expect(ufByIbgeCode(0)).toBeUndefined();
  });
});
