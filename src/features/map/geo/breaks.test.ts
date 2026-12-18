import { describe, expect, it } from 'vitest';

import { bandOf, computeBands } from './breaks';

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('computeBands', () => {
  it('[0,0,0] → só a faixa neutra do zero', () => {
    const bands = computeBands([0, 0, 0]);
    expect(bands).toHaveLength(1);
    expect(bands[0]).toMatchObject({ index: 0, min: 0, max: 0, label: '0' });
  });

  it('lista vazia → nenhuma faixa', () => {
    expect(computeBands([])).toEqual([]);
  });

  it('[1..40] → 5 faixas crescentes, contíguas e "arredondadas", cobrindo até o máximo', () => {
    const bands = computeBands(range(1, 40));
    expect(bands).toHaveLength(5);
    expect(bands.map((b) => b.index)).toEqual([1, 2, 3, 4, 5]);
    for (let i = 1; i < bands.length; i++) {
      expect(bands[i]?.min).toBe((bands[i - 1]?.max ?? 0) + 1); // sem buracos nem sobreposição
      expect(bands[i]?.max).toBeGreaterThan(bands[i - 1]?.max ?? 0);
    }
    expect(bands[0]?.min).toBe(1);
    expect(bands.at(-1)?.max).toBe(40);
    // limites superiores (exceto o último, que é o máximo real) são números "redondos"
    for (const band of bands.slice(0, -1)) {
      expect(band.max <= 10 || band.max % 5 === 0, `limite ${band.max}`).toBe(true);
    }
  });

  it('valores todos iguais → 1 faixa', () => {
    const bands = computeBands([4, 4, 4, 4]);
    expect(bands).toHaveLength(1);
    expect(bands[0]).toMatchObject({ index: 1, min: 4, max: 4, label: '4' });
  });

  it('o 0 fica sempre isolado, em faixa própria antes das demais', () => {
    const bands = computeBands([0, 0, 3, 5, 9, 14]);
    expect(bands[0]).toMatchObject({ index: 0, min: 0, max: 0 });
    expect(bands.slice(1).every((b) => b.min >= 1)).toBe(true);
  });

  it('poucos valores distintos → no máximo uma faixa por valor distinto', () => {
    const few = computeBands([1, 2, 2, 3]);
    expect(few.length).toBeGreaterThanOrEqual(2);
    expect(few.length).toBeLessThanOrEqual(3);
    expect(computeBands([0, 1, 7])).toHaveLength(3); // zero + 2 faixas
  });

  it('é determinístico e independe da ordem dos valores', () => {
    const values = [12, 3, 0, 40, 7, 7, 19, 1];
    expect(computeBands(values)).toEqual(computeBands([...values].reverse()));
    expect(computeBands(values)).toEqual(computeBands(values));
  });

  it('os rótulos são legíveis: "1–2", "3–5" e a última faixa com "+"', () => {
    const bands = computeBands(range(1, 40));
    expect(bands[0]?.label).toMatch(/^\d+–\d+$/);
    expect(bands.at(-1)?.label).toMatch(/^\d+\+$/);
  });

  it('valores grandes arredondam para múltiplos "redondos" (centenas)', () => {
    const bands = computeBands([10, 120, 380, 950, 1234]);
    for (const band of bands.slice(0, -1)) expect(band.max % 5 === 0 || band.max <= 10).toBe(true);
    expect(bands.at(-1)?.max).toBe(1234);
  });
});

describe('colorIndex (posição na paleta)', () => {
  it('o zero é sempre a cor neutra (0) e o maior valor sempre a mais escura (5), mesmo com poucas faixas', () => {
    const three = computeBands([0, 3, 12, 18]);
    expect(three[0]?.colorIndex).toBe(0);
    expect(three.at(-1)?.colorIndex).toBe(5);
    expect(computeBands(range(1, 40)).map((b) => b.colorIndex)).toEqual([1, 2, 3, 4, 5]);
  });

  it('as faixas se espalham pela paleta: 2 faixas → 1 e 5; 3 → 1, 3, 5', () => {
    expect(computeBands([1, 9]).map((b) => b.colorIndex)).toEqual([1, 5]);
    expect(computeBands([1, 5, 9]).map((b) => b.colorIndex)).toEqual([1, 3, 5]);
  });

  it('uma única faixa positiva usa uma cor forte (4)', () => {
    expect(computeBands([4, 4]).map((b) => b.colorIndex)).toEqual([4]);
  });
});

describe('bandOf', () => {
  const bands = computeBands([0, 1, 2, 3, 5, 8, 13, 21, 34]);

  it('acha a faixa de cada valor (0 → faixa neutra)', () => {
    expect(bandOf(0, bands)?.index).toBe(0);
    expect(bandOf(1, bands)?.index).toBe(1);
    expect(bandOf(34, bands)?.index).toBe(bands.at(-1)?.index);
  });

  it('todo valor presente cai em exatamente uma faixa', () => {
    for (const v of [0, 1, 2, 3, 5, 8, 13, 21, 34]) {
      expect(bands.filter((b) => v >= b.min && v <= b.max)).toHaveLength(1);
      expect(bandOf(v, bands)).toBeDefined();
    }
  });

  it('valor fora das faixas → undefined', () => {
    expect(bandOf(999, bands)).toBeUndefined();
    expect(bandOf(5, [])).toBeUndefined();
  });
});
