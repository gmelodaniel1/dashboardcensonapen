import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import {
  AccessType,
  AgeGroup,
  MacroRegion,
  Modality,
  Pillar,
  Profession,
  type UF,
} from '@/domain/schemas/enums';
import { CONDITIONS } from '@/domain/taxonomy/conditions';

import type { DatasetIndex } from './dataset-index';
import type { Scope } from './scope';

type ChartsDTO = DashboardViewDTO['charts'];

const MAX_CONDITIONS = 10;

/** Séries dos gráficos (SPEC §8.3), todas sobre o escopo C* (E* para as unidades). */
export function computeCharts(index: DatasetIndex, scope: Scope): ChartsDTO {
  const regionCount = new Map<MacroRegion, number>();
  const stateCount = new Map<UF, number>();
  const pillarCount = new Map<Pillar, number>();
  const accessCount = new Map<AccessType, number>();
  const modalityCenters = new Map<Modality, number>();
  const conditionCount = new Map<string, number>();
  const professionCount = new Map<Profession, number>();
  const ageGroupCount = new Map<AgeGroup, number>();

  const bump = <K>(map: Map<K, number>, key: K): void => {
    map.set(key, (map.get(key) ?? 0) + 1);
  };

  for (const id of scope.centerIds) {
    const center = index.centers.get(id);
    const derived = index.derived.get(id);
    if (!center || !derived) continue;
    bump(regionCount, derived.macroRegion);
    bump(stateCount, center.location.stateCode);
    for (const p of derived.pillars) bump(pillarCount, p);
    for (const a of derived.accessTypes) bump(accessCount, a);
    for (const m of derived.modalities) bump(modalityCenters, m);
    for (const c of derived.conditionIds) bump(conditionCount, c);
    for (const prof of derived.professions) bump(professionCount, prof);
    for (const age of derived.ageGroups) bump(ageGroupCount, age);
  }

  const modalityUnits = new Map<Modality, number>();
  for (const id of scope.equipmentIds) {
    const e = index.equipments.get(id);
    if (!e) continue;
    for (const m of e.modalities) {
      modalityUnits.set(m, (modalityUnits.get(m) ?? 0) + e.quantity);
    }
  }

  return {
    // As 5 regiões sempre, na ordem fixa N, NE, CO, SE, S (inclusive com 0).
    byRegion: MacroRegion.options.map((region) => ({
      region,
      count: regionCount.get(region) ?? 0,
    })),
    // Só UFs com centros: decrescente, empate em ordem alfabética.
    byState: [...stateCount.entries()]
      .map(([uf, count]) => ({ uf, count }))
      .sort((a, b) => b.count - a.count || (a.uf < b.uf ? -1 : a.uf > b.uf ? 1 : 0)),
    // Decrescente por centros; empate por unidades e depois pela ordem do enum.
    modalityRanking: Modality.options
      .map((modality) => ({
        modality,
        centers: modalityCenters.get(modality) ?? 0,
        units: modalityUnits.get(modality) ?? 0,
      }))
      .filter((m) => m.centers > 0 || m.units > 0)
      .sort(
        (a, b) =>
          b.centers - a.centers ||
          b.units - a.units ||
          Modality.options.indexOf(a.modality) - Modality.options.indexOf(b.modality),
      ),
    byPillar: Pillar.options.map((pillar) => ({ pillar, count: pillarCount.get(pillar) ?? 0 })),
    byAccess: AccessType.options.map((access) => ({ access, count: accessCount.get(access) ?? 0 })),
    byCondition: CONDITIONS.map((c, idx) => ({
      conditionId: c.id,
      count: conditionCount.get(c.id) ?? 0,
      idx,
    }))
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count || a.idx - b.idx)
      .slice(0, MAX_CONDITIONS)
      .map(({ conditionId, count }) => ({ conditionId, count })),
    byProfession: Profession.options.map((profession, idx) => ({
      profession,
      count: professionCount.get(profession) ?? 0,
      idx,
    }))
      .filter((p) => p.count > 0)
      .sort((a, b) => b.count - a.count || a.idx - b.idx)
      .map(({ profession, count }) => ({ profession, count })),
    byAgeGroup: AgeGroup.options.map((ageGroup) => ({
      ageGroup,
      count: ageGroupCount.get(ageGroup) ?? 0,
    })),
  };
}
