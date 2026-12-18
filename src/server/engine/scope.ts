import type { DashboardFilters } from '@/domain/schemas/filters';

import type { DatasetIndex } from './dataset-index';
import { centerMatchesOwnSearch, filterCenters, professionalMatchesSearch } from './filter-centers';
import { tokenize } from './normalize';

/** Os três conjuntos que alimentam KPIs, gráficos, mapa e diretório (SPEC §7.3). */
export interface Scope {
  /** C*: centros que passam em todos os filtros. */
  readonly centerIds: string[];
  /** P*: profissionais, sem duplicatas, na ordem do dataset. */
  readonly professionalIds: string[];
  /** E*: equipamentos dos centros de C*, restritos pela modalidade se ela estiver ativa. */
  readonly equipmentIds: string[];
}

/**
 * Calcula C*, P* e E* exatamente como a SPEC §7.3.
 *
 * P* = { p | ∃ c ∈ C*: (c,p) é vínculo ∧ (professions inativo ∨ p.profession ∈ professions)
 *                      ∧ (q inativo ∨ centerMatchesOwn(c,q) ∨ professionalMatches(p,q)) }
 * E* = { e | e.centerId ∈ C* ∧ (modalities inativo ∨ e.modalities ∩ modalities ≠ ∅) }
 *
 * Por isso, ao buscar "Silva", P* traz só os Silvas, e não todos os colegas dos mesmos centros.
 */
export function computeScope(index: DatasetIndex, filters: DashboardFilters): Scope {
  const centerIds = filterCenters(index, filters);
  const inScope = new Set(centerIds);

  const tokens = tokenize(filters.q ?? '');
  const searching = tokens.length > 0;
  const professionFilter = filters.professions?.length ? filters.professions : undefined;

  const professionalIds: string[] = [];
  for (const [id, professional] of index.professionals) {
    if (professionFilter && !professionFilter.includes(professional.profession)) continue;

    const qualifies = (index.affiliationsByProfessional.get(id) ?? []).some(
      (a) =>
        inScope.has(a.centerId) &&
        (!searching ||
          centerMatchesOwnSearch(index, a.centerId, tokens) ||
          professionalMatchesSearch(index, id, tokens)),
    );
    if (qualifies) professionalIds.push(id);
  }

  const modalityFilter = filters.modalities?.length ? filters.modalities : undefined;
  const equipmentIds: string[] = [];
  for (const [id, equipment] of index.equipments) {
    if (!inScope.has(equipment.centerId)) continue;
    if (modalityFilter && !equipment.modalities.some((m) => modalityFilter.includes(m))) continue;
    equipmentIds.push(id);
  }

  return { centerIds, professionalIds, equipmentIds };
}
