import type {
  Center,
  CenterAffiliation,
  Equipment,
  NapenDataset,
  Professional,
  ServiceOffering,
} from '@/domain/schemas/entities';
import {
  AccessType,
  AgeGroup,
  type MacroRegion,
  Modality,
  Pillar,
  Profession,
  type ServiceStatus,
} from '@/domain/schemas/enums';
import { CONDITIONS, getCondition } from '@/domain/taxonomy/conditions';
import { MODALITY_LABELS } from '@/domain/taxonomy/labels';
import { regionOf, ufInfo } from '@/domain/taxonomy/uf';

import { normalize } from './normalize';

/** Atributos DERIVADOS de um centro (SPEC §4.2). Calculados aqui, nunca armazenados. */
export interface CenterDerived {
  readonly macroRegion: MacroRegion;
  /** ∪ centro.modalities ∪ equipamentos (quantity > 0) ∪ `modalitiesUsed` dos serviços. */
  readonly modalities: readonly Modality[];
  /** `declaredPillars` ∪ pilar dos serviços. */
  readonly pillars: readonly Pillar[];
  readonly accessTypes: readonly AccessType[];
  readonly conditionIds: readonly string[];
  readonly professions: readonly Profession[];
  readonly ageGroups: readonly AgeGroup[];
  readonly status: ServiceStatus | undefined;
}

/** Índice imutável do dataset: Maps por id, adjacências, derivados e textos de busca normalizados. */
export interface DatasetIndex {
  /** Ids dos centros, na ordem do dataset. */
  readonly centerIds: readonly string[];
  readonly centers: ReadonlyMap<string, Center>;
  readonly professionals: ReadonlyMap<string, Professional>;
  readonly equipments: ReadonlyMap<string, Equipment>;
  readonly services: ReadonlyMap<string, ServiceOffering>;
  readonly servicesByCenter: ReadonlyMap<string, readonly ServiceOffering[]>;
  readonly equipmentsByCenter: ReadonlyMap<string, readonly Equipment[]>;
  readonly affiliationsByCenter: ReadonlyMap<string, readonly CenterAffiliation[]>;
  readonly affiliationsByProfessional: ReadonlyMap<string, readonly CenterAffiliation[]>;
  readonly derived: ReadonlyMap<string, CenterDerived>;
  /** Texto normalizado do centro para a busca (SPEC §7.4). */
  readonly centerHaystack: ReadonlyMap<string, string>;
  readonly professionalHaystack: ReadonlyMap<string, string>;
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = map.get(k);
    if (list) list.push(item);
    else map.set(k, [item]);
  }
  return map;
}

/** Os valores de `values` presentes em `set`, na ordem de `order` (determinístico). */
function inOrder<T extends string>(order: readonly T[], set: ReadonlySet<T>): readonly T[] {
  return Object.freeze(order.filter((value) => set.has(value)));
}

const CONDITION_IDS_IN_ORDER: readonly string[] = CONDITIONS.map((c) => c.id);

function deriveCenter(
  center: Center,
  equipments: readonly Equipment[],
  services: readonly ServiceOffering[],
  professions: ReadonlySet<Profession>,
): CenterDerived {
  const modalities = new Set<Modality>(center.modalities ?? []);
  for (const e of equipments) if (e.quantity > 0) for (const m of e.modalities) modalities.add(m);
  for (const s of services) for (const m of s.modalitiesUsed) modalities.add(m);

  const pillars = new Set<Pillar>(center.declaredPillars);
  const accessTypes = new Set<AccessType>(center.accessTypes ?? []);
  const conditionIds = new Set<string>(center.conditionIds ?? []);
  for (const s of services) {
    pillars.add(s.pillar);
    for (const a of s.accessTypes) accessTypes.add(a);
    for (const c of s.conditionIds) conditionIds.add(c);
  }

  const allProfessions = new Set<Profession>(professions);
  for (const p of center.professions ?? []) allProfessions.add(p);

  const ageGroups = new Set<AgeGroup>(center.ageGroups ?? []);

  return Object.freeze({
    macroRegion: regionOf(center.location.stateCode),
    modalities: inOrder(Modality.options, modalities),
    pillars: inOrder(Pillar.options, pillars),
    accessTypes: inOrder(AccessType.options, accessTypes),
    conditionIds: inOrder(CONDITION_IDS_IN_ORDER, conditionIds),
    professions: inOrder(Profession.options, allProfessions),
    ageGroups: inOrder(AgeGroup.options, ageGroups),
    status: center.status,
  });
}

function buildCenterHaystack(
  center: Center,
  services: readonly ServiceOffering[],
  derived: CenterDerived,
): string {
  // LGPD: centros não autorizados no mapa público não indexam nome/sigla/instituição.
  const isPublic = center.publicOnMap !== false;
  const parts: string[] = [
    ...(isPublic ? [center.name, center.acronym ?? '', center.institutionName] : []),
    center.location.city,
    center.location.stateCode,
    ufInfo(center.location.stateCode).name,
  ];
  if (isPublic) {
    for (const s of services) parts.push(s.name);
  }
  for (const id of derived.conditionIds) {
    const condition = getCondition(id);
    /* v8 ignore next -- toda UF/condição/centro do índice tem entrada; defesa contra dados sujos */
    if (condition) parts.push(condition.label, ...condition.aliases);
  }
  for (const m of derived.modalities) parts.push(MODALITY_LABELS[m]);
  return normalize(parts.join(' '));
}

function freezeLists<T>(map: Map<string, T[]>): Map<string, readonly T[]> {
  for (const list of map.values()) Object.freeze(list);
  return map;
}

/** Constrói o índice. O dataset recebido não é alterado. */
export function buildIndex(ds: NapenDataset): DatasetIndex {
  const centers = new Map(ds.centers.map((c) => [c.id, c]));
  const professionals = new Map(ds.professionals.map((p) => [p.id, p]));
  const equipments = new Map(ds.equipments.map((e) => [e.id, e]));
  const services = new Map(ds.services.map((s) => [s.id, s]));

  const servicesByCenter = groupBy(ds.services, (s) => s.centerId);
  const equipmentsByCenter = groupBy(ds.equipments, (e) => e.centerId);
  const affiliationsByCenter = groupBy(ds.affiliations, (a) => a.centerId);
  const affiliationsByProfessional = groupBy(ds.affiliations, (a) => a.professionalId);

  // Todo centro tem entrada (lista vazia) em cada adjacência por centro.
  for (const c of ds.centers) {
    for (const map of [servicesByCenter, equipmentsByCenter, affiliationsByCenter]) {
      if (!map.has(c.id)) map.set(c.id, []);
    }
  }

  const derived = new Map<string, CenterDerived>();
  const centerHaystack = new Map<string, string>();
  for (const c of ds.centers) {
    const professions = new Set<Profession>();
    for (const a of affiliationsByCenter.get(c.id) ?? []) {
      const p = professionals.get(a.professionalId);
      /* v8 ignore next -- toda UF/condição/centro do índice tem entrada; defesa contra dados sujos */
      if (p) professions.add(p.profession);
    }
    const d = deriveCenter(
      c,
      /* v8 ignore next -- toda UF/condição/centro do índice tem entrada; defesa contra dados sujos */
      equipmentsByCenter.get(c.id) ?? [],
      /* v8 ignore next -- toda UF/condição/centro do índice tem entrada; defesa contra dados sujos */
      servicesByCenter.get(c.id) ?? [],
      professions,
    );
    derived.set(c.id, d);
    /* v8 ignore next -- toda UF/condição/centro do índice tem entrada; defesa contra dados sujos */
    centerHaystack.set(c.id, buildCenterHaystack(c, servicesByCenter.get(c.id) ?? [], d));
  }

  const professionalHaystack = new Map(
    ds.professionals.map((p) => [p.id, normalize([p.fullName, ...p.specialties].join(' '))]),
  );

  return Object.freeze({
    centerIds: Object.freeze(ds.centers.map((c) => c.id)),
    centers,
    professionals,
    equipments,
    services,
    servicesByCenter: freezeLists(servicesByCenter),
    equipmentsByCenter: freezeLists(equipmentsByCenter),
    affiliationsByCenter: freezeLists(affiliationsByCenter),
    affiliationsByProfessional: freezeLists(affiliationsByProfessional),
    derived,
    centerHaystack,
    professionalHaystack,
  });
}
