import type { DashboardFilters } from '@/domain/schemas/filters';

import type { DatasetIndex } from './dataset-index';
import { tokenize } from './normalize';
import { matchesAllTokens } from './search';

/** Facetas cujo filtro pode ser ignorado (usado pelas contagens das facetas e pelo mapa). */
export type FacetKey =
  | 'regions'
  | 'states'
  | 'types'
  | 'natures'
  | 'pillars'
  | 'modalities'
  | 'conditions'
  | 'access'
  | 'professions'
  | 'ageGroups'
  | 'statuses'
  | 'verified';

export interface FilterOptions {
  /** Ignora o filtro desta faceta (as demais, inclusive a correlação por serviço, continuam). */
  exclude?: FacetKey;
}

/** `true` se o filtro de array tem valores. Arrays vazios são inativos. */
function active<T>(values: readonly T[] | undefined): values is readonly T[] {
  return values !== undefined && values.length > 0;
}

/** Interseção não vazia entre uma lista derivada e os valores do filtro. */
function intersects<T>(derived: readonly T[], wanted: readonly T[]): boolean {
  return derived.some((value) => wanted.includes(value));
}

/** A busca casa com o texto do PRÓPRIO centro (nome, sigla, instituição, cidade, UF, serviços…). */
export function centerMatchesOwnSearch(
  index: DatasetIndex,
  centerId: string,
  tokens: readonly string[],
): boolean {
  return matchesAllTokens(index.centerHaystack.get(centerId) ?? '', tokens);
}

/** A busca casa com o nome ou as especialidades do profissional. */
export function professionalMatchesSearch(
  index: DatasetIndex,
  professionalId: string,
  tokens: readonly string[],
): boolean {
  return matchesAllTokens(index.professionalHaystack.get(professionalId) ?? '', tokens);
}

/** `matchSearch(c)` da SPEC §7.4: o próprio centro OU algum profissional vinculado casa. */
function centerMatchesSearch(
  index: DatasetIndex,
  centerId: string,
  tokens: readonly string[],
): boolean {
  if (centerMatchesOwnSearch(index, centerId, tokens)) return true;
  return (index.affiliationsByCenter.get(centerId) ?? []).some((a) =>
    professionalMatchesSearch(index, a.professionalId, tokens),
  );
}

/**
 * Grupo correlacionado por serviço (SPEC §7.2, D1): `modalities`, `conditions` e `access`.
 * - Só `modalities` ativo → usa o derivado do centro (equipamento sem serviço também conta).
 * - `conditions` ou `access` ativo → existe UM serviço que satisfaz TODOS os filtros ativos do grupo.
 */
function matchesServiceGroup(
  index: DatasetIndex,
  centerId: string,
  filters: DashboardFilters,
  exclude: FacetKey | undefined,
): boolean {
  const modalities = exclude === 'modalities' ? undefined : filters.modalities;
  const conditions = exclude === 'conditions' ? undefined : filters.conditions;
  const access = exclude === 'access' ? undefined : filters.access;

  const hasModalities = active(modalities);
  const hasConditions = active(conditions);
  const hasAccess = active(access);

  if (!hasModalities && !hasConditions && !hasAccess) return true;

  if (hasModalities && !hasConditions && !hasAccess) {
    return intersects(index.derived.get(centerId)?.modalities ?? [], modalities);
  }

  const services = index.servicesByCenter.get(centerId) ?? [];
  if (services.length === 0) {
    // Modo III Censo (1 linha = 1 serviço, sem aba Servicos separada): avalia no derivado do centro.
    const derived = index.derived.get(centerId);
    if (!derived) return false;
    return (
      (!hasModalities || intersects(derived.modalities, modalities)) &&
      (!hasConditions || intersects(derived.conditionIds, conditions)) &&
      (!hasAccess || intersects(derived.accessTypes, access))
    );
  }

  return services.some(
    (s) =>
      (!hasModalities || intersects(s.modalitiesUsed, modalities)) &&
      (!hasConditions || intersects(s.conditionIds, conditions)) &&
      (!hasAccess || intersects(s.accessTypes, access)),
  );
}

/**
 * O centro passa em TODOS os filtros (E entre facetas, OU dentro de cada uma)?
 * Um centro inexistente nunca passa.
 */
export function centerMatches(
  index: DatasetIndex,
  centerId: string,
  filters: DashboardFilters,
  opts: FilterOptions = {},
): boolean {
  const center = index.centers.get(centerId);
  const derived = index.derived.get(centerId);
  if (!center || !derived) return false;

  const { exclude } = opts;
  const on = (key: FacetKey): boolean => exclude !== key;

  if (on('regions') && active(filters.regions) && !filters.regions.includes(derived.macroRegion)) {
    return false;
  }
  if (
    on('states') &&
    active(filters.states) &&
    !filters.states.includes(center.location.stateCode)
  ) {
    return false;
  }
  if (on('types') && active(filters.types) && !filters.types.includes(center.type)) return false;
  if (on('natures') && active(filters.natures) && !filters.natures.includes(center.legalNature)) {
    return false;
  }
  if (on('pillars') && active(filters.pillars) && !intersects(derived.pillars, filters.pillars)) {
    return false;
  }
  if (on('verified') && filters.verified === true && !center.isVerifiedMember) return false;
  if (
    on('professions') &&
    active(filters.professions) &&
    !intersects(derived.professions, filters.professions)
  ) {
    return false;
  }
  if (
    on('ageGroups') &&
    active(filters.ageGroups) &&
    !intersects(derived.ageGroups, filters.ageGroups)
  ) {
    return false;
  }
  if (
    on('statuses') &&
    active(filters.statuses) &&
    (derived.status === undefined || !filters.statuses.includes(derived.status))
  ) {
    return false;
  }

  if (!matchesServiceGroup(index, centerId, filters, exclude)) return false;

  // A busca nunca é "excluída": não é uma faceta.
  const tokens = tokenize(filters.q ?? '');
  if (tokens.length > 0 && !centerMatchesSearch(index, centerId, tokens)) return false;

  return true;
}

/** C*: ids dos centros que passam nos filtros, na ordem do dataset. */
export function filterCenters(
  index: DatasetIndex,
  filters: DashboardFilters,
  opts: FilterOptions = {},
): string[] {
  return index.centerIds.filter((id) => centerMatches(index, id, filters, opts));
}
