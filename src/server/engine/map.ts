import type { CenterMarkerDTO, MapDTO } from '@/domain/schemas/dtos';
import { LegalNature, Modality, UF } from '@/domain/schemas/enums';
import type { DashboardFilters } from '@/domain/schemas/filters';

import type { DatasetIndex } from './dataset-index';
import { computeScope, type Scope } from './scope';

type AreaStats = MapDTO['national'];
type StateEntry = MapDTO['states'][number];
type Focus = NonNullable<MapDTO['focus']>;

const MAX_TOP_MODALITIES = 3;

const emptyNature = (): Record<LegalNature, number> =>
  Object.fromEntries(LegalNature.options.map((n) => [n, 0])) as Record<LegalNature, number>;

/** Quantos profissionais de P* têm vínculo com algum centro de C* em cada "área" (UF ou município). */
function professionalsByArea(
  index: DatasetIndex,
  scope: Scope,
  areaOf: (centerId: string) => string | undefined,
): Map<string, number> {
  const inScope = new Set(scope.centerIds);
  const counts = new Map<string, number>();
  for (const id of scope.professionalIds) {
    // D31: a pessoa conta UMA vez em cada área em que tem vínculo (e uma vez no total nacional).
    const areas = new Set<string>();
    for (const a of index.affiliationsByProfessional.get(id) ?? []) {
      if (!inScope.has(a.centerId)) continue;
      const area = areaOf(a.centerId);
      if (area !== undefined) areas.add(area);
    }
    for (const area of areas) counts.set(area, (counts.get(area) ?? 0) + 1);
  }
  // Modo III Censo: soma applicatorsCount para centros sem vínculos nominais individuais.
  for (const centerId of scope.centerIds) {
    if ((index.affiliationsByCenter.get(centerId)?.length ?? 0) > 0) continue;
    const center = index.centers.get(centerId);
    if (!center || center.applicatorsCount === undefined) continue;
    const area = areaOf(centerId);
    if (area !== undefined) counts.set(area, (counts.get(area) ?? 0) + center.applicatorsCount);
  }
  return counts;
}

function unitsByArea(
  index: DatasetIndex,
  scope: Scope,
  areaOf: (centerId: string) => string | undefined,
): Map<string, number> {
  const units = new Map<string, number>();
  for (const id of scope.equipmentIds) {
    const e = index.equipments.get(id);
    if (!e) continue;
    const area = areaOf(e.centerId);
    if (area !== undefined) units.set(area, (units.get(area) ?? 0) + e.quantity);
  }
  // Modo III Censo: soma equipmentCount para centros sem registros individuais de equipamento.
  for (const centerId of scope.centerIds) {
    if ((index.equipmentsByCenter.get(centerId)?.length ?? 0) > 0) continue;
    const center = index.centers.get(centerId);
    if (!center || center.equipmentCount === undefined) continue;
    const area = areaOf(centerId);
    if (area !== undefined) units.set(area, (units.get(area) ?? 0) + center.equipmentCount);
  }
  return units;
}

function buildStates(index: DatasetIndex, scope: Scope): StateEntry[] {
  const ufOf = (centerId: string): string | undefined =>
    index.centers.get(centerId)?.location.stateCode;
  const professionals = professionalsByArea(index, scope, ufOf);
  const units = unitsByArea(index, scope, ufOf);
  const total = scope.centerIds.length;

  const centersByUf = new Map<UF, string[]>();
  for (const id of scope.centerIds) {
    const uf = index.centers.get(id)?.location.stateCode;
    /* v8 ignore next -- os ids de `scope` vêm do próprio índice */
    if (uf === undefined) continue;
    centersByUf.set(uf, [...(centersByUf.get(uf) ?? []), id]);
  }

  return UF.options.map((uf): StateEntry => {
    /* v8 ignore next -- os ids vêm do próprio índice */
    const ids = centersByUf.get(uf) ?? [];
    const byLegalNature = emptyNature();
    const modalityCenters = new Map<Modality, number>();
    for (const id of ids) {
      const center = index.centers.get(id);
      if (center) byLegalNature[center.legalNature] += 1;
      for (const m of index.derived.get(id)?.modalities ?? []) {
        modalityCenters.set(m, (modalityCenters.get(m) ?? 0) + 1);
      }
    }
    const topModalities = Modality.options
      .filter((m) => (modalityCenters.get(m) ?? 0) > 0)
      .sort(
        (a, b) =>
          (modalityCenters.get(b) ?? 0) - (modalityCenters.get(a) ?? 0) ||
          Modality.options.indexOf(a) - Modality.options.indexOf(b),
      )
      .slice(0, MAX_TOP_MODALITIES);

    return {
      uf,
      centers: ids.length,
      professionals: professionals.get(uf) ?? 0,
      equipmentUnits: units.get(uf) ?? 0,
      byLegalNature,
      topModalities,
      shareOfNationalCenters: total === 0 ? 0 : ids.length / total,
    };
  });
}

function buildFocus(index: DatasetIndex, scope: Scope, uf: UF): Focus {
  const ibgeOf = (centerId: string): string | undefined =>
    index.centers.get(centerId)?.location.cityIbgeCode;
  const professionals = professionalsByArea(index, scope, ibgeOf);
  const units = unitsByArea(index, scope, ibgeOf);

  const byMunicipality = new Map<string, { name: string; ids: string[] }>();
  for (const id of scope.centerIds) {
    const center = index.centers.get(id);
    if (!center) continue;
    const key = center.location.cityIbgeCode;
    const entry = byMunicipality.get(key) ?? { name: center.location.city, ids: [] };
    entry.ids.push(id);
    byMunicipality.set(key, entry);
  }

  const byName = (a: string, b: string): number => a.localeCompare(b, 'pt-BR');

  const municipalities = [...byMunicipality.entries()]
    .map(([ibgeCode, { name, ids }]) => ({
      ibgeCode,
      name,
      centers: ids.length,
      /* v8 ignore next -- os ids vêm do próprio índice */
      professionals: professionals.get(ibgeCode) ?? 0,
      /* v8 ignore next -- os ids vêm do próprio índice */
      equipmentUnits: units.get(ibgeCode) ?? 0,
      centerList: ids
        .flatMap((id) => {
          const c = index.centers.get(id);
          // LGPD: apenas centros autorizados aparecem nominalmente na lista do município.
          return c && c.publicOnMap !== false
            ? /* v8 ignore next -- os ids vêm do próprio índice */
              [{ id, name: c.name, ...(c.acronym !== undefined ? { acronym: c.acronym } : {}) }]
            : [];
        })
        .sort((a, b) => byName(a.name, b.name) || byName(a.id, b.id)),
    }))
    .sort((a, b) => byName(a.name, b.name) || byName(a.ibgeCode, b.ibgeCode));

  return { uf, municipalities };
}

function buildMarkers(
  index: DatasetIndex,
  scope: Scope,
): { markers: CenterMarkerDTO[]; withoutCoordinates: number } {
  const markers: CenterMarkerDTO[] = [];
  let withoutCoordinates = 0;
  for (const id of scope.centerIds) {
    const c = index.centers.get(id);
    /* v8 ignore next -- os ids de `scope` vêm do próprio índice */
    if (!c || c.publicOnMap === false) continue;
    const coords = c.location.coordinates;
    if (!coords) {
      withoutCoordinates += 1;
      continue;
    }
    markers.push({
      id,
      name: c.name,
      ...(c.acronym !== undefined ? { acronym: c.acronym } : {}),
      institutionName: c.institutionName,
      city: c.location.city,
      cityIbgeCode: c.location.cityIbgeCode,
      stateCode: c.location.stateCode,
      type: c.type,
      legalNature: c.legalNature,
      lat: coords.lat,
      lng: coords.lng,
      /* v8 ignore next -- todo centro do índice tem derivados */
      modalities: [...(index.derived.get(id)?.modalities ?? [])],
    });
  }
  return { markers, withoutCoordinates };
}

/**
 * Dados dos dois níveis do mapa (SPEC §8.4, D28–D31). Entrega os três indicadores de uma vez
 * (centros, profissionais, unidades), para a troca de aba do mapa não precisar de servidor.
 *
 * - Nível Brasil (`national`, `states`): ignora o filtro `states`, como uma faceta, para o país
 *   inteiro continuar visível com as UFs não selecionadas esmaecidas.
 * - Nível Estado (`focus`): só quando `states` tem exatamente 1 UF; usa o escopo normal.
 */
export function computeMap(index: DatasetIndex, filters: DashboardFilters): MapDTO {
  const { states: _ignored, ...withoutStates } = filters;
  const nationalScope = computeScope(index, withoutStates);
  const scope = filters.states?.length ? computeScope(index, filters) : nationalScope;

  let aggregatedApplicators = 0;
  let aggregatedEquipments = 0;
  for (const centerId of nationalScope.centerIds) {
    const center = index.centers.get(centerId);
    if (!center) continue;
    if ((index.affiliationsByCenter.get(centerId)?.length ?? 0) === 0 && center.applicatorsCount !== undefined) {
      aggregatedApplicators += center.applicatorsCount;
    }
    if ((index.equipmentsByCenter.get(centerId)?.length ?? 0) === 0 && center.equipmentCount !== undefined) {
      aggregatedEquipments += center.equipmentCount;
    }
  }
  const professionalsAll = nationalScope.professionalIds.length + aggregatedApplicators;
  let equipmentUnits = aggregatedEquipments;
  for (const id of nationalScope.equipmentIds)
    /* v8 ignore next -- os ids de `scope` vêm do próprio índice */
    equipmentUnits += index.equipments.get(id)?.quantity ?? 0;
  const national: AreaStats = {
    centers: nationalScope.centerIds.length,
    professionals: professionalsAll,
    equipmentUnits,
  };

  const [onlyUf] = filters.states ?? [];
  const focus =
    filters.states?.length === 1 && onlyUf !== undefined ? buildFocus(index, scope, onlyUf) : null;
  const { markers, withoutCoordinates } = buildMarkers(index, scope);

  return {
    national,
    states: buildStates(index, nationalScope),
    focus,
    markers,
    centersWithoutCoordinates: withoutCoordinates,
  };
}
