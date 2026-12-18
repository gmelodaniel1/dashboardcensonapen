import {
  AccessType,
  AgeGroup,
  CenterType,
  LegalNature,
  MacroRegion,
  Modality,
  Pillar,
  Profession,
  ServiceStatus,
  UF,
} from '../schemas/enums';
import {
  type DashboardFilters,
  DashboardView,
  type DirectoryQuery,
  DirectoryTab,
} from '../schemas/filters';
import { CONDITIONS } from '../taxonomy/conditions';
import { normalizeText } from '../text';

/** Formato aceito: `URLSearchParams` ou o `searchParams` do Next (valor simples, lista ou ausente). */
export type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

const MAX_Q_LENGTH = 100;
const MIN_Q_NORMALIZED_LENGTH = 2;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

/** Valores brutos do param, na ordem. Nunca lança; entrada estranha vira lista vazia. */
function rawValues(input: RawParams | null | undefined, key: string): string[] {
  if (input === null || input === undefined) return [];
  if (input instanceof URLSearchParams) return input.getAll(key);
  if (typeof input !== 'object' || !Object.hasOwn(input, key)) return [];
  const value = input[key];
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string');
  return [];
}

/** CSV + chave repetida → tokens aparados e não vazios. */
function csvTokens(input: RawParams | null | undefined, key: string): Set<string> {
  const tokens = new Set<string>();
  for (const raw of rawValues(input, key)) {
    for (const part of raw.split(',')) {
      const token = part.trim();
      if (token !== '') tokens.add(token);
    }
  }
  return tokens;
}

/** Mantém só os valores do enum, sem duplicatas, na ordem do enum. `undefined` se nada sobrar. */
function enumList<T extends string>(
  input: RawParams | null | undefined,
  key: string,
  options: readonly T[],
): T[] | undefined {
  const tokens = csvTokens(input, key);
  const result = options.filter((option) => tokens.has(option));
  return result.length > 0 ? result : undefined;
}

function firstValue(input: RawParams | null | undefined, key: string): string | undefined {
  return rawValues(input, key)[0];
}

/** Inteiro positivo "solto" (aceita `2.7` → 2); lixo → `undefined`. */
function looseInt(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Parse leniente (SPEC §6.1): valores inválidos são descartados em silêncio, nunca lança,
 * arrays vazios viram ausência de chave, duplicatas somem e a ordem segue a do enum
 * (chaves de cache estáveis).
 */
export function parseFilters(input: RawParams | null | undefined): DashboardFilters {
  const filters: DashboardFilters = {};

  const q = firstValue(input, 'q')?.trim().slice(0, MAX_Q_LENGTH).trim();
  if (q !== undefined && normalizeText(q).length >= MIN_Q_NORMALIZED_LENGTH) filters.q = q;

  const regions = enumList(input, 'regions', MacroRegion.options);
  if (regions) filters.regions = regions;
  const states = enumList(input, 'states', UF.options);
  if (states) filters.states = states;
  const types = enumList(input, 'types', CenterType.options);
  if (types) filters.types = types;
  const natures = enumList(input, 'natures', LegalNature.options);
  if (natures) filters.natures = natures;
  const pillars = enumList(input, 'pillars', Pillar.options);
  if (pillars) filters.pillars = pillars;
  const modalities = enumList(input, 'modalities', Modality.options);
  if (modalities) filters.modalities = modalities;

  const conditionTokens = csvTokens(input, 'conditions');
  const conditions = CONDITIONS.map((c) => c.id).filter((id) => conditionTokens.has(id));
  if (conditions.length > 0) filters.conditions = conditions;

  const access = enumList(input, 'access', AccessType.options);
  if (access) filters.access = access;
  const professions = enumList(input, 'professions', Profession.options);
  if (professions) filters.professions = professions;
  const ageGroups = enumList(input, 'ageGroups', AgeGroup.options);
  if (ageGroups) filters.ageGroups = ageGroups;
  const statuses = enumList(input, 'statuses', ServiceStatus.options);
  if (statuses) filters.statuses = statuses;

  if (firstValue(input, 'verified') === '1') filters.verified = true;

  return filters;
}

/** Aba principal ativa via `?view=` (padrão `mapa`). Valores inválidos voltam para `mapa`. */
export function parseDashboardView(input: RawParams | null | undefined): DashboardView {
  const parsed = DashboardView.safeParse(firstValue(input, 'view'));
  return parsed.success ? parsed.data : 'mapa';
}

/** `tab`, `page`, `pageSize` e `sort` com os padrões e limites da SPEC (§6, §11.3). */
export function parseDirectoryQuery(input: RawParams | null | undefined): DirectoryQuery {
  const tab = DirectoryTab.safeParse(firstValue(input, 'tab'));

  const page = looseInt(firstValue(input, 'page'));
  const pageSize = looseInt(firstValue(input, 'pageSize'));
  const sort = firstValue(input, 'sort')?.trim();

  return {
    tab: tab.success ? tab.data : 'centers',
    page: page === undefined ? 1 : Math.max(1, page),
    pageSize:
      pageSize === undefined ? DEFAULT_PAGE_SIZE : Math.min(MAX_PAGE_SIZE, Math.max(1, pageSize)),
    sort: sort === undefined || sort === '' ? undefined : sort,
  };
}

const ARRAY_FILTER_KEYS = [
  'regions',
  'states',
  'types',
  'natures',
  'pillars',
  'modalities',
  'conditions',
  'access',
  'professions',
  'ageGroups',
  'statuses',
] as const satisfies readonly (keyof DashboardFilters)[];

/** Inverso de `parseFilters`: arrays em CSV, `verified=1`, vazios omitidos. */
export function serializeFilters(filters: DashboardFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q !== undefined && filters.q !== '') params.set('q', filters.q);
  for (const key of ARRAY_FILTER_KEYS) {
    const values = filters[key];
    if (values !== undefined && values.length > 0) params.set(key, values.join(','));
  }
  if (filters.verified === true) params.set('verified', '1');
  return params;
}

/** 1 por faceta ativa; `q` e `verified` contam 1 cada. */
export function countActiveFilters(filters: DashboardFilters): number {
  let count = 0;
  if (filters.q !== undefined && filters.q !== '') count += 1;
  for (const key of ARRAY_FILTER_KEYS) {
    if ((filters[key]?.length ?? 0) > 0) count += 1;
  }
  if (filters.verified === true) count += 1;
  return count;
}

export function isEmptyFilters(filters: DashboardFilters): boolean {
  return countActiveFilters(filters) === 0;
}
