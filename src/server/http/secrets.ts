import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';

/** Hash antes de comparar: os dois lados têm o mesmo tamanho e a comparação é em tempo constante. */
const digest = (value: string): Buffer => createHash('sha256').update(value).digest();

/** Compara segredos em tempo constante (sem vazar o tamanho nem o ponto da diferença). */
export function secretsMatch(given: string, expected: string): boolean {
  return timingSafeEqual(digest(given), digest(expected));
}
