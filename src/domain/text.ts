/**
 * Normalização de texto para busca (SPEC §7.4): NFD → sem diacríticos → minúsculas →
 * não-alfanuméricos viram espaço → espaços colapsados → trim.
 *
 * Mora em `domain` porque o parse de filtros (domínio) e o motor de busca (engine, T11)
 * precisam da MESMA definição. O engine reexporta esta função.
 */
export function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
