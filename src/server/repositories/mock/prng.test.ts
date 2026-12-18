import { describe, expect, it } from 'vitest';

import { chance, int, mulberry32, pick, sample, shuffle, weighted } from './prng';

describe('mulberry32', () => {
  it('é determinístico: a mesma seed gera a mesma sequência', () => {
    const a = mulberry32(2018);
    const b = mulberry32(2018);
    const seqA = Array.from({ length: 20 }, () => a());
    const seqB = Array.from({ length: 20 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it('seeds diferentes geram sequências diferentes', () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });

  it('gera números em [0, 1)', () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('helpers', () => {
  it('int é inclusivo nos dois extremos e cobre o intervalo', () => {
    const rng = mulberry32(1);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) seen.add(int(rng, 2, 5));
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });

  it('pick escolhe um elemento da lista e falha em lista vazia', () => {
    const rng = mulberry32(1);
    expect(['a', 'b', 'c']).toContain(pick(rng, ['a', 'b', 'c']));
    expect(() => pick(rng, [])).toThrow();
  });

  it('weighted respeita os pesos (peso 0 nunca sai)', () => {
    const rng = mulberry32(3);
    const counts = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 3000; i++) {
      counts[
        weighted(rng, [
          { value: 'a' as const, weight: 3 },
          { value: 'b' as const, weight: 1 },
          { value: 'c' as const, weight: 0 },
        ])
      ]++;
    }
    expect(counts.c).toBe(0);
    expect(counts.a / counts.b).toBeGreaterThan(2);
    expect(counts.a / counts.b).toBeLessThan(4.5);
  });

  it('sample devolve n itens distintos; n maior que a lista devolve todos', () => {
    const rng = mulberry32(9);
    const s = sample(rng, [1, 2, 3, 4, 5, 6], 4);
    expect(s).toHaveLength(4);
    expect(new Set(s).size).toBe(4);
    expect(sample(rng, [1, 2], 5).sort()).toEqual([1, 2]);
  });

  it('shuffle é uma permutação e não altera a entrada', () => {
    const rng = mulberry32(5);
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = shuffle(rng, input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...out].sort((a, b) => a - b)).toEqual(input);
  });

  it('chance(0) nunca e chance(1) sempre', () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 100; i++) {
      expect(chance(rng, 0)).toBe(false);
      expect(chance(rng, 1)).toBe(true);
    }
  });
});
