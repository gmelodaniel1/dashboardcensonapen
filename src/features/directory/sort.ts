import { DIRECTORY_SORTS, type DirectoryTab } from '@/domain/schemas/filters';

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  key: string;
  dir: SortDirection;
}

/** Ordenação efetiva da aba: a da URL se estiver na whitelist (SPEC §11.3); senão, o padrão. */
export function currentSort(tab: DirectoryTab, raw: string | null | undefined): SortState {
  const allowed = DIRECTORY_SORTS[tab];
  const value = raw && allowed.includes(raw) ? raw : (allowed[0] ?? 'name:asc');
  const [key = '', dir = 'asc'] = value.split(':');
  return { key, dir: dir === 'desc' ? 'desc' : 'asc' };
}

/** Direções permitidas para a coluna (vazio = coluna sem ordenação, não clicável). */
export function allowedDirections(tab: DirectoryTab, key: string): SortDirection[] {
  return DIRECTORY_SORTS[tab]
    .filter((option) => option.startsWith(`${key}:`))
    .map((option) => (option.endsWith(':desc') ? 'desc' : 'asc'));
}

/**
 * Próxima ordenação ao clicar no cabeçalho: alterna asc/desc se a coluna aceitar as duas;
 * se aceitar só uma, aplica essa; se não aceitar nenhuma, devolve `undefined`.
 */
export function nextSort(tab: DirectoryTab, key: string, current: SortState): string | undefined {
  const directions = allowedDirections(tab, key);
  const first = directions[0];
  if (first === undefined) return undefined;
  if (current.key === key && directions.length > 1) {
    return `${key}:${current.dir === 'asc' ? 'desc' : 'asc'}`;
  }
  return `${key}:${first}`;
}
