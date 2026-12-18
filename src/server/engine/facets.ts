import type { FacetOptionDTO, FacetsDTO } from '@/domain/schemas/dtos';
import {
  AccessType,
  AgeGroup,
  CenterType,
  ConditionGroupId,
  LegalNature,
  MacroRegion,
  Modality,
  Pillar,
  Profession,
  ServiceStatus,
  UF,
} from '@/domain/schemas/enums';
import type { DashboardFilters } from '@/domain/schemas/filters';
import { CONDITIONS, conditionsOf } from '@/domain/taxonomy/conditions';

import type { DatasetIndex } from './dataset-index';
import { filterCenters } from './filter-centers';

/** Chaves de `DashboardFilters` cujo valor é uma lista (facetas de múltipla escolha). */
type ListFacet =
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
  | 'statuses';

/**
 * Contagens das facetas (SPEC §8.2, D4):
 *
 *   counts[f][v] = |{ c ∈ C*_(sem f) | c possui v }|
 *
 * Em vez de reimplementar "c possui v" para cada faceta, o valor `v` entra como o ÚNICO valor
 * do filtro `f` e o motor de centros decide. Assim o count usa exatamente a mesma semântica
 * dos filtros, inclusive a correlação por serviço (FC2): com `access=[SUS]` ativo, o count de
 * `modalities.rTMS` exige um serviço rTMS + SUS.
 */
export function computeFacets(index: DatasetIndex, filters: DashboardFilters): FacetsDTO {
  const countWith = (facet: ListFacet, values: readonly string[]): number =>
    filterCenters(index, { ...filters, [facet]: values }).length;

  const options = <T extends string>(facet: ListFacet, all: readonly T[]): FacetOptionDTO[] => {
    const selected: readonly string[] = filters[facet] ?? [];
    return all.map((value) => ({
      value,
      count: countWith(facet, [value]),
      selected: selected.includes(value),
    }));
  };

  const selectedConditions: readonly string[] = filters.conditions ?? [];

  return {
    regions: options('regions', MacroRegion.options),
    states: options('states', UF.options),
    types: options('types', CenterType.options),
    natures: options('natures', LegalNature.options),
    pillars: options('pillars', Pillar.options),
    modalities: options('modalities', Modality.options),
    conditions: CONDITIONS.map((c) => ({
      value: c.id,
      group: c.group,
      count: countWith('conditions', [c.id]),
      selected: selectedConditions.includes(c.id),
    })),
    // Centros distintos com QUALQUER condição do grupo (um centro com 2 do mesmo grupo conta 1).
    conditionGroups: ConditionGroupId.options.map((group) => ({
      group,
      count: countWith(
        'conditions',
        conditionsOf(group).map((c) => c.id),
      ),
    })),
    access: options('access', AccessType.options),
    professions: options('professions', Profession.options),
    ageGroups: options('ageGroups', AgeGroup.options),
    statuses: options('statuses', ServiceStatus.options),
    verified: {
      count: filterCenters(index, { ...filters, verified: true }).length,
      selected: filters.verified === true,
    },
  };
}
