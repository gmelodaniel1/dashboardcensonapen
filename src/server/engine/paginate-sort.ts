import type {
  CenterSummaryDTO,
  EquipmentRowDTO,
  Paginated,
  ProfessionalRowDTO,
} from '@/domain/schemas/dtos';
import { DIRECTORY_SORTS, type DirectoryTab } from '@/domain/schemas/filters';

const MAX_PAGE_SIZE = 100;

/** Valida `raw` contra a whitelist da aba; qualquer outro valor usa o padrão. */
export function parseSort(tab: DirectoryTab, raw: string | undefined): string {
  const allowed = DIRECTORY_SORTS[tab];
  /* v8 ignore next -- toda aba tem ao menos uma ordenação */
  const fallback = allowed[0] ?? 'name:asc';
  return raw !== undefined && allowed.includes(raw) ? raw : fallback;
}

type Direction = 'asc' | 'desc';

const textCompare = (a: string, b: string): number =>
  a.localeCompare(b, 'pt-BR', { sensitivity: 'base' });

/** Comparador de um campo; o sinal é aplicado depois, e o desempate é sempre por id crescente. */
function sortWith<T extends { id: string }>(
  rows: readonly T[],
  compare: (a: T, b: T) => number,
  dir: Direction,
): T[] {
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => sign * compare(a, b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

const CENTER_COMPARE: Record<string, (a: CenterSummaryDTO, b: CenterSummaryDTO) => number> = {
  name: (a, b) => textCompare(a.name, b.name),
  state: (a, b) => textCompare(a.stateCode, b.stateCode),
  professionals: (a, b) => a.professionalsCount - b.professionalsCount,
  equipment: (a, b) => a.equipmentUnits - b.equipmentUnits,
};

const PROFESSIONAL_COMPARE: Record<
  string,
  (a: ProfessionalRowDTO, b: ProfessionalRowDTO) => number
> = {
  name: (a, b) => textCompare(a.fullName, b.fullName),
  profession: (a, b) => textCompare(a.profession, b.profession),
  centers: (a, b) => a.centers.length - b.centers.length,
};

const EQUIPMENT_COMPARE: Record<string, (a: EquipmentRowDTO, b: EquipmentRowDTO) => number> = {
  units: (a, b) => a.quantity - b.quantity,
  name: (a, b) => textCompare(a.name, b.name),
  manufacturer: (a, b) => textCompare(a.manufacturer, b.manufacturer),
  state: (a, b) => textCompare(a.center.stateCode, b.center.stateCode),
};

function split(sort: string): { field: string; dir: Direction } {
  const [field = '', dir = 'asc'] = sort.split(':');
  return { field, dir: dir === 'desc' ? 'desc' : 'asc' };
}

/**
 * Ordena as linhas da aba. A chave passa pela whitelist (valor inválido → padrão da aba).
 * Ordem estável: empates são resolvidos por `id`. Não altera a lista recebida.
 */
export function sortRows(
  rows: readonly CenterSummaryDTO[],
  sortKey: string | undefined,
  tab: 'centers',
): CenterSummaryDTO[];
export function sortRows(
  rows: readonly ProfessionalRowDTO[],
  sortKey: string | undefined,
  tab: 'professionals',
): ProfessionalRowDTO[];
export function sortRows(
  rows: readonly EquipmentRowDTO[],
  sortKey: string | undefined,
  tab: 'equipments',
): EquipmentRowDTO[];
export function sortRows(
  rows: readonly (CenterSummaryDTO | ProfessionalRowDTO | EquipmentRowDTO)[],
  sortKey: string | undefined,
  tab: DirectoryTab,
): (CenterSummaryDTO | ProfessionalRowDTO | EquipmentRowDTO)[] {
  const { field, dir } = split(parseSort(tab, sortKey));
  if (tab === 'centers') {
    const compare = CENTER_COMPARE[field];
    /* v8 ignore next -- parseSort garante uma chave conhecida */
    return compare ? sortWith(rows as readonly CenterSummaryDTO[], compare, dir) : [...rows];
  }
  if (tab === 'professionals') {
    const compare = PROFESSIONAL_COMPARE[field];
    /* v8 ignore next -- parseSort garante uma chave conhecida */
    return compare ? sortWith(rows as readonly ProfessionalRowDTO[], compare, dir) : [...rows];
  }
  const compare = EQUIPMENT_COMPARE[field];
  /* v8 ignore next -- parseSort garante uma chave conhecida */
  return compare ? sortWith(rows as readonly EquipmentRowDTO[], compare, dir) : [...rows];
}

/**
 * Paginação no servidor (SPEC §11.4): `totalPages = max(1, ceil(total / pageSize))`; `page` acima
 * do total devolve a última página. `pageSize` é limitado a 1..100.
 */
export function paginate<T>(rows: readonly T[], page: number, pageSize: number): Paginated<T> {
  const size = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(pageSize)));
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(totalPages, Math.max(1, Math.floor(page)));
  const start = (current - 1) * size;
  return {
    items: rows.slice(start, start + size),
    page: current,
    pageSize: size,
    total,
    totalPages,
  };
}
