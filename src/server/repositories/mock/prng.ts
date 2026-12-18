/** Gerador de números pseudoaleatórios: função sem argumentos que devolve um número em [0, 1). */
export type Rng = () => number;

/** mulberry32: PRNG pequeno e determinístico (mesma seed → mesma sequência, em qualquer máquina). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Inteiro em [min, max], inclusive nos dois extremos. */
export function int(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** `true` com probabilidade `p`. */
export function chance(rng: Rng, p: number): boolean {
  return rng() < p;
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  const item = items[Math.floor(rng() * items.length)];
  if (item === undefined) throw new Error('pick: lista vazia');
  return item;
}

export interface Weighted<T> {
  value: T;
  weight: number;
}

/** Sorteio com pesos. Peso 0 nunca é sorteado. */
export function weighted<T>(rng: Rng, items: readonly Weighted<T>[]): T {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  if (!(total > 0)) throw new Error('weighted: soma dos pesos deve ser positiva');
  let r = rng() * total;
  for (const item of items) {
    if (item.weight <= 0) continue;
    r -= item.weight;
    if (r < 0) return item.value;
  }
  // Salvaguarda contra arredondamento: devolve o último item com peso.
  const last = [...items].reverse().find((i) => i.weight > 0);
  if (!last) throw new Error('weighted: nenhum item com peso');
  return last.value;
}

/** Embaralha (Fisher–Yates) uma cópia da lista. */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a === undefined || b === undefined) continue;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

/** `n` itens distintos (ou todos, se a lista for menor), em ordem aleatória. */
export function sample<T>(rng: Rng, items: readonly T[], n: number): T[] {
  return shuffle(rng, items).slice(0, Math.max(0, n));
}
