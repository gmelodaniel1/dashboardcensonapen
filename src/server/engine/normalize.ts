import { normalizeText } from '@/domain/text';

/**
 * Normalização de busca (SPEC §7.4): NFD → sem diacríticos → minúsculas → não-alfanuméricos
 * viram espaço → espaços colapsados. Definida em `domain/text.ts` (o parse de filtros usa a mesma).
 */
export const normalize = normalizeText;

const MIN_TOKEN_LENGTH = 2;

/** Tokens da busca: normalizados, separados por espaço, sem tokens com menos de 2 caracteres. */
export function tokenize(query: string): string[] {
  return normalize(query)
    .split(' ')
    .filter((token) => token.length >= MIN_TOKEN_LENGTH);
}
