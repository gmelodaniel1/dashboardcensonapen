import type { DashboardKpisDTO } from '@/domain/schemas/dtos';
import { LegalNature } from '@/domain/schemas/enums';

import type { DatasetIndex } from './dataset-index';
import { normalize } from './normalize';
import type { Scope } from './scope';

/** KPIs do topo (SPEC §8.1). Cada KPI conta a PRÓPRIA entidade, restrita pelos filtros que a atingem (D3). */
export function computeKpis(index: DatasetIndex, scope: Scope): DashboardKpisDTO {
  // 1. Centros (inclui públicos e não-públicos nos agregados; publicTotal conta os visíveis no mapa)
  const byLegalNature = Object.fromEntries(LegalNature.options.map((n) => [n, 0])) as Record<
    LegalNature,
    number
  >;
  const states = new Set<string>();
  const cities = new Set<string>();
  let publicTotal = 0;
  let aggregatedApplicators = 0;
  let aggregatedEquipments = 0;

  for (const id of scope.centerIds) {
    const center = index.centers.get(id);
    if (!center) continue;
    byLegalNature[center.legalNature] += 1;
    if (center.publicOnMap !== false) publicTotal += 1;
    states.add(center.location.stateCode);
    // A chave inclui a UF: existem cidades homônimas em estados diferentes.
    cities.add(`${center.location.stateCode}|${normalize(center.location.city)}`);
    if ((index.affiliationsByCenter.get(id)?.length ?? 0) === 0 && center.applicatorsCount !== undefined) {
      aggregatedApplicators += center.applicatorsCount;
    }
    if ((index.equipmentsByCenter.get(id)?.length ?? 0) === 0 && center.equipmentCount !== undefined) {
      aggregatedEquipments += center.equipmentCount;
    }
  }

  // 2. Profissionais / Aplicadores (P* quando individuais; soma de applicatorsCount no modo III Censo)
  let withLattesOrOrcid = 0;
  for (const id of scope.professionalIds) {
    const p = index.professionals.get(id);
    if (p && (p.lattesUrl !== undefined || p.orcid !== undefined)) withLattesOrOrcid += 1;
  }

  // 3. Parque tecnológico
  let units = aggregatedEquipments;
  const models = new Set<string>();
  for (const id of scope.equipmentIds) {
    const e = index.equipments.get(id);
    if (!e) continue;
    units += e.quantity;
    if (e.quantity > 0) models.add(`${normalize(e.manufacturer)}|${normalize(e.name)}`);
  }

  return {
    centers: { total: scope.centerIds.length, publicTotal, byLegalNature },
    professionals: {
      total: scope.professionalIds.length + aggregatedApplicators,
      withLattesOrOrcid,
    },
    equipment: { units, distinctModels: models.size },
    coverage: { states: states.size, totalStates: 27, cities: cities.size },
  };
}
