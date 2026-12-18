import type {
  CenterDetailDTO,
  CenterMarkerDTO,
  CenterSummaryDTO,
  EquipmentRowDTO,
  ProfessionalRowDTO,
  RecentCenterDTO,
} from '@/domain/schemas/dtos';
import type { Center, CenterAffiliation, Professional } from '@/domain/schemas/entities';
import { AffiliationRole } from '@/domain/schemas/enums';
import { getCondition } from '@/domain/taxonomy/conditions';

import type { DatasetIndex } from './dataset-index';
import type { Scope } from './scope';

// Projeções entidade → DTO (SPEC §9). Nenhuma delas expõe `centerId` de entidade nem campos
// internos do índice. Campos opcionais ausentes ficam SEM a chave (nada de `undefined` explícito).

const optional = <K extends string, V>(key: K, value: V | undefined): { [P in K]?: V } =>
  (value === undefined ? {} : { [key]: value }) as { [P in K]?: V };

const textCompare = (a: string, b: string): number =>
  a.localeCompare(b, 'pt-BR', { sensitivity: 'base' });

export function toCenterSummary(
  index: DatasetIndex,
  centerId: string,
): CenterSummaryDTO | undefined {
  const center = index.centers.get(centerId);
  const derived = index.derived.get(centerId);
  // LGPD: serviços não autorizados para o mapa público não entram no diretório nem no drawer.
  if (!center || !derived || center.publicOnMap === false) return undefined;

  const equipments = index.equipmentsByCenter.get(centerId) ?? [];
  const equipmentUnits =
    equipments.length > 0
      ? equipments.reduce((sum, e) => sum + e.quantity, 0)
      : (center.equipmentCount ?? 0);

  const affiliations = index.affiliationsByCenter.get(centerId) ?? [];
  const professionalsCount =
    affiliations.length > 0
      ? new Set(affiliations.map((a) => a.professionalId)).size
      : (center.applicatorsCount ?? 0);

  return {
    id: center.id,
    name: center.name,
    ...optional('acronym', center.acronym),
    institutionName: center.institutionName,
    type: center.type,
    legalNature: center.legalNature,
    city: center.location.city,
    stateCode: center.location.stateCode,
    macroRegion: derived.macroRegion,
    pillars: [...derived.pillars],
    modalities: [...derived.modalities],
    accessTypes: [...derived.accessTypes],
    ...(derived.ageGroups.length > 0 ? { ageGroups: [...derived.ageGroups] } : {}),
    ...optional('status', derived.status),
    professionalsCount,
    equipmentUnits,
    isVerifiedMember: center.isVerifiedMember,
  };
}

/** `undefined` para centros sem coordenadas ou não públicos (LGPD). */
export function toCenterMarker(index: DatasetIndex, centerId: string): CenterMarkerDTO | undefined {
  const center = index.centers.get(centerId);
  const coordinates = center?.location.coordinates;
  if (!center || !coordinates || center.publicOnMap === false) return undefined;
  return {
    id: center.id,
    name: center.name,
    ...optional('acronym', center.acronym),
    institutionName: center.institutionName,
    city: center.location.city,
    cityIbgeCode: center.location.cityIbgeCode,
    stateCode: center.location.stateCode,
    type: center.type,
    legalNature: center.legalNature,
    lat: coordinates.lat,
    lng: coordinates.lng,
    /* v8 ignore next -- o índice pré-popula as listas e os ids vêm dele */
    modalities: [...(index.derived.get(centerId)?.modalities ?? [])],
  };
}

const ROLE_ORDER = AffiliationRole.options; // Coordenador > Pesquisador > Clínico Associado

function toTeamMember(
  professional: Professional,
  affiliation: CenterAffiliation,
): CenterDetailDTO['team'][number] {
  return {
    professionalId: professional.id,
    fullName: professional.fullName,
    title: professional.title,
    profession: professional.profession,
    role: affiliation.role,
    specialties: [...professional.specialties],
    ...optional('lattesUrl', professional.lattesUrl),
    ...optional('orcid', professional.orcid),
  };
}

export function toCenterDetail(index: DatasetIndex, centerId: string): CenterDetailDTO | undefined {
  const center: Center | undefined = index.centers.get(centerId);
  const summary = toCenterSummary(index, centerId);
  if (!center || !summary) return undefined;

  /* v8 ignore next -- o índice pré-popula as listas e os ids vêm dele */
  const team = (index.affiliationsByCenter.get(centerId) ?? [])
    .flatMap((a) => {
      const professional = index.professionals.get(a.professionalId);
      return professional ? [toTeamMember(professional, a)] : [];
    })
    .sort(
      (a, b) =>
        ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) ||
        textCompare(a.fullName, b.fullName) ||
        (a.professionalId < b.professionalId ? -1 : a.professionalId > b.professionalId ? 1 : 0),
    );

  const derived = index.derived.get(centerId);
  const conditions = (derived?.conditionIds ?? []).map((id) => ({
    id,
    label: getCondition(id)?.label ?? id,
  }));

  return {
    ...summary,
    ...optional('address', center.location.address),
    ...optional('cep', center.location.cep),
    ...optional('coordinates', center.location.coordinates && { ...center.location.coordinates }),
    contact: { ...center.contact },
    ...optional('joinedYear', center.joinedYear),
    ...optional('startedYear', center.startedYear),
    ...optional('neuromodulationShare', center.neuromodulationShare),
    ...(derived && derived.professions.length > 0 ? { professions: [...derived.professions] } : {}),
    ...(conditions.length > 0 ? { conditions } : {}),
    updatedAt: center.updatedAt,
    team,
    /* v8 ignore next -- o índice pré-popula as listas e os ids vêm dele */
    equipments: (index.equipmentsByCenter.get(centerId) ?? []).map(
      ({ centerId: _omit, ...equipment }) => ({
        ...equipment,
        modalities: [...equipment.modalities],
        purposes: [...equipment.purposes],
      }),
    ),
    /* v8 ignore next -- o índice pré-popula as listas e os ids vêm dele */
    services: (index.servicesByCenter.get(centerId) ?? []).map(
      ({ centerId: _omitCenter, conditionIds, ...service }) => ({
        ...service,
        modalitiesUsed: [...service.modalitiesUsed],
        accessTypes: [...service.accessTypes],
        /* v8 ignore next -- o índice pré-popula as listas e os ids vêm dele */
        conditions: conditionIds.map((id) => ({ id, label: getCondition(id)?.label ?? id })),
      }),
    ),
  };
}

/** `scopeCenterIds`: C*. A linha lista só os vínculos com centros desse conjunto. */
export function toProfessionalRow(
  index: DatasetIndex,
  professionalId: string,
  scopeCenterIds: ReadonlySet<string> | readonly string[],
): ProfessionalRowDTO | undefined {
  const professional = index.professionals.get(professionalId);
  if (!professional) return undefined;
  const inScope = (id: string): boolean =>
    Array.isArray(scopeCenterIds)
      ? scopeCenterIds.includes(id)
      : (scopeCenterIds as ReadonlySet<string>).has(id);

  /* v8 ignore next -- o índice pré-popula as listas e os ids vêm dele */
  const centers = (index.affiliationsByProfessional.get(professionalId) ?? []).flatMap((a) => {
    const center = index.centers.get(a.centerId);
    /* v8 ignore next -- o índice pré-popula as listas e os ids vêm dele */
    return center && inScope(a.centerId)
      ? [{ id: center.id, name: center.name, stateCode: center.location.stateCode, role: a.role }]
      : [];
  });

  return {
    id: professional.id,
    fullName: professional.fullName,
    title: professional.title,
    profession: professional.profession,
    specialties: [...professional.specialties],
    ...optional('lattesUrl', professional.lattesUrl),
    ...optional('orcid', professional.orcid),
    centers,
  };
}

export function toEquipmentRow(
  index: DatasetIndex,
  equipmentId: string,
): EquipmentRowDTO | undefined {
  const equipment = index.equipments.get(equipmentId);
  const center = equipment && index.centers.get(equipment.centerId);
  if (!equipment || !center) return undefined;
  const { centerId: _omit, ...rest } = equipment;
  return {
    ...rest,
    modalities: [...equipment.modalities],
    purposes: [...equipment.purposes],
    center: {
      id: center.id,
      name: center.name,
      city: center.location.city,
      stateCode: center.location.stateCode,
    },
  };
}

/** Últimos cadastros públicos (LGPD), ordenados por `updatedAt` decrescente. */
export function computeRecentCenters(
  index: DatasetIndex,
  scope: Scope,
  limit = 5,
): RecentCenterDTO[] {
  const timestampOf = (iso: string): number => {
    const ms = Date.parse(iso);
    return Number.isFinite(ms) ? ms : 0;
  };

  return scope.centerIds
    .flatMap((id) => {
      const center = index.centers.get(id);
      if (!center || center.publicOnMap === false) return [];
      return [
        {
          id: center.id,
          name: center.name,
          ...optional('acronym', center.acronym),
          city: center.location.city,
          stateCode: center.location.stateCode,
          legalNature: center.legalNature,
          modalities: [...(index.derived.get(id)?.modalities ?? [])],
          updatedAt: center.updatedAt,
        } satisfies RecentCenterDTO,
      ];
    })
    .sort(
      (a, b) =>
        timestampOf(b.updatedAt) - timestampOf(a.updatedAt) ||
        textCompare(a.name, b.name) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, limit);
}
