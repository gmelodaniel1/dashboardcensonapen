import { z } from 'zod';

import {
  AcademicTitle,
  AccessType,
  AffiliationRole,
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
} from './enums';
import { Center, Equipment, ServiceOffering } from './entities';
import { DashboardFilters, DirectoryTab } from './filters';

// DTOs de saída (SPEC §9). A UI e a API só enxergam estas formas, nunca as entidades.
// Regras: nenhum DTO expõe `centerId` de entidade nem campos internos do índice.

const Count = z.number().int();

// ── Centros ───────────────────────────────────────────────────────────────────

export const CenterSummaryDTO = z.object({
  id: z.string(),
  name: z.string(),
  acronym: z.string().optional(),
  institutionName: z.string(),
  type: CenterType,
  legalNature: LegalNature,
  city: z.string(),
  stateCode: UF,
  macroRegion: MacroRegion,
  pillars: z.array(Pillar),
  modalities: z.array(Modality),
  accessTypes: z.array(AccessType),
  ageGroups: z.array(AgeGroup).optional(),
  status: ServiceStatus.optional(),
  professionalsCount: Count,
  equipmentUnits: Count,
  isVerifiedMember: z.boolean(),
});
export type CenterSummaryDTO = z.infer<typeof CenterSummaryDTO>;

export const CenterMarkerDTO = z.object({
  id: z.string(),
  name: z.string(),
  acronym: z.string().optional(),
  institutionName: z.string(),
  city: z.string(),
  cityIbgeCode: z.string(),
  stateCode: UF,
  type: CenterType,
  legalNature: LegalNature.optional(),
  lat: z.number(),
  lng: z.number(),
  /** Resumo rápido do popup. */
  modalities: z.array(Modality),
});
export type CenterMarkerDTO = z.infer<typeof CenterMarkerDTO>;

export const RecentCenterDTO = z.object({
  id: z.string(),
  name: z.string(),
  acronym: z.string().optional(),
  city: z.string(),
  stateCode: UF,
  legalNature: LegalNature,
  modalities: z.array(Modality),
  updatedAt: z.string(),
});
export type RecentCenterDTO = z.infer<typeof RecentCenterDTO>;

export const CenterDetailDTO = CenterSummaryDTO.extend({
  address: z.string().optional(),
  cep: z.string().optional(),
  coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
  contact: Center.shape.contact,
  joinedYear: Count.optional(),
  startedYear: Count.optional(),
  neuromodulationShare: z.string().optional(),
  professions: z.array(Profession).optional(),
  conditions: z.array(z.object({ id: z.string(), label: z.string() })).optional(),
  updatedAt: z.string(),
  /** Ordem: Coordenador > Pesquisador > Clínico Associado, depois por nome. */
  team: z.array(
    z.object({
      professionalId: z.string(),
      fullName: z.string(),
      title: AcademicTitle,
      profession: Profession,
      role: AffiliationRole,
      specialties: z.array(z.string()),
      lattesUrl: z.string().optional(),
      orcid: z.string().optional(),
    }),
  ),
  equipments: z.array(Equipment.omit({ centerId: true })),
  services: z.array(
    ServiceOffering.omit({ centerId: true, conditionIds: true }).extend({
      conditions: z.array(z.object({ id: z.string(), label: z.string() })),
    }),
  ),
});
export type CenterDetailDTO = z.infer<typeof CenterDetailDTO>;

// ── Linhas do diretório ───────────────────────────────────────────────────────

export const ProfessionalRowDTO = z.object({
  id: z.string(),
  fullName: z.string(),
  title: AcademicTitle,
  profession: Profession,
  specialties: z.array(z.string()),
  lattesUrl: z.string().optional(),
  orcid: z.string().optional(),
  /** Só os vínculos com centros dentro do escopo atual (C*). */
  centers: z.array(
    z.object({ id: z.string(), name: z.string(), stateCode: UF, role: AffiliationRole }),
  ),
});
export type ProfessionalRowDTO = z.infer<typeof ProfessionalRowDTO>;

export const EquipmentRowDTO = Equipment.omit({ centerId: true }).extend({
  center: z.object({ id: z.string(), name: z.string(), city: z.string(), stateCode: UF }),
});
export type EquipmentRowDTO = z.infer<typeof EquipmentRowDTO>;

export const Paginated = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: Count,
    pageSize: Count,
    total: Count,
    totalPages: Count,
  });
export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

// ── KPIs e facetas ────────────────────────────────────────────────────────────

export const DashboardKpisDTO = z.object({
  centers: z.object({
    total: Count,
    publicTotal: Count,
    /** Record exaustivo (Zod 4): todas as chaves de gestão são obrigatórias, mesmo com 0. */
    byLegalNature: z.record(LegalNature, Count),
  }),
  professionals: z.object({ total: Count, withLattesOrOrcid: Count }),
  equipment: z.object({ units: Count, distinctModels: Count }),
  coverage: z.object({ states: Count, totalStates: z.literal(27), cities: Count }),
});
export type DashboardKpisDTO = z.infer<typeof DashboardKpisDTO>;

export const FacetOptionDTO = z.object({
  value: z.string(),
  count: Count,
  selected: z.boolean(),
});
export type FacetOptionDTO = z.infer<typeof FacetOptionDTO>;

export const FacetsDTO = z.object({
  regions: z.array(FacetOptionDTO),
  states: z.array(FacetOptionDTO),
  types: z.array(FacetOptionDTO),
  natures: z.array(FacetOptionDTO),
  pillars: z.array(FacetOptionDTO),
  modalities: z.array(FacetOptionDTO),
  conditions: z.array(FacetOptionDTO.extend({ group: ConditionGroupId })),
  conditionGroups: z.array(z.object({ group: ConditionGroupId, count: Count })),
  access: z.array(FacetOptionDTO),
  professions: z.array(FacetOptionDTO),
  ageGroups: z.array(FacetOptionDTO),
  statuses: z.array(FacetOptionDTO),
  verified: z.object({ count: Count, selected: z.boolean() }),
});
export type FacetsDTO = z.infer<typeof FacetsDTO>;

// ── Mapa (SPEC §8.4) ──────────────────────────────────────────────────────────

export const AreaStatsDTO = z.object({
  centers: Count,
  professionals: Count,
  equipmentUnits: Count,
});
export type AreaStatsDTO = z.infer<typeof AreaStatsDTO>;

export const MapDTO = z.object({
  national: AreaStatsDTO,
  /** As 27 UFs, inclusive as zeradas. */
  states: z
    .array(
      AreaStatsDTO.extend({
        uf: UF,
        byLegalNature: z.record(LegalNature, Count),
        topModalities: z.array(Modality).max(3),
        shareOfNationalCenters: z.number().min(0).max(1),
      }),
    )
    .length(27),
  /** ≠ null sse `filters.states` tem exatamente 1 UF. */
  focus: z
    .object({
      uf: UF,
      /** Só municípios com pelo menos 1 centro no escopo. */
      municipalities: z.array(
        AreaStatsDTO.extend({
          ibgeCode: z.string().regex(/^\d{7}$/),
          name: z.string(),
          centerList: z.array(
            z.object({ id: z.string(), name: z.string(), acronym: z.string().optional() }),
          ),
        }),
      ),
    })
    .nullable(),
  /** Centros do escopo com coordenadas (exibidos só no nível Estado). */
  markers: z.array(CenterMarkerDTO),
  centersWithoutCoordinates: Count,
});
export type MapDTO = z.infer<typeof MapDTO>;

// ── Dashboard completo ────────────────────────────────────────────────────────

export const DashboardViewDTO = z.object({
  meta: z.object({
    generatedAt: z.string(),
    datasetVersion: z.string(),
    dataUpdatedAt: z.string(),
    /** D26: a fonte está indisponível e estamos servindo o último dataset válido. */
    dataStale: z.boolean(),
    appliedFilters: DashboardFilters,
    activeFilterCount: Count,
    scopeCounts: z.object({ centers: Count, professionals: Count, equipments: Count }),
  }),
  kpis: DashboardKpisDTO,
  facets: FacetsDTO,
  charts: z.object({
    byRegion: z.array(z.object({ region: MacroRegion, count: Count })),
    byState: z.array(z.object({ uf: UF, count: Count })),
    modalityRanking: z.array(z.object({ modality: Modality, centers: Count, units: Count })),
    byPillar: z.array(z.object({ pillar: Pillar, count: Count })),
    byAccess: z.array(z.object({ access: AccessType, count: Count })),
    byCondition: z.array(z.object({ conditionId: z.string(), count: Count })).optional(),
    byProfession: z.array(z.object({ profession: Profession, count: Count })).optional(),
    byAgeGroup: z.array(z.object({ ageGroup: AgeGroup, count: Count })).optional(),
  }),
  map: MapDTO,
  recentCenters: z.array(RecentCenterDTO).optional(),
});
export type DashboardViewDTO = z.infer<typeof DashboardViewDTO>;

// ── Metadados ─────────────────────────────────────────────────────────────────

export const DatasetVersionDTO = z.object({
  version: z.string(),
  updatedAt: z.string(),
  dataStale: z.boolean(),
});
export type DatasetVersionDTO = z.infer<typeof DatasetVersionDTO>;

/** Rótulos de todos os enums de filtro + UFs + condições, para a UI e para consumidores da API. */
export const TaxonomyDTO = z.object({
  labels: z.object({
    regions: z.record(MacroRegion, z.string()),
    types: z.record(CenterType, z.string()),
    natures: z.record(LegalNature, z.string()),
    pillars: z.record(Pillar, z.string()),
    modalities: z.record(Modality, z.string()),
    access: z.record(AccessType, z.string()),
    professions: z.record(Profession, z.string()),
    ageGroups: z.record(AgeGroup, z.string()),
    statuses: z.record(ServiceStatus, z.string()),
  }),
  ufs: z.array(z.object({ code: UF, name: z.string(), region: MacroRegion })),
  conditionGroups: z.array(
    z.object({
      id: ConditionGroupId,
      label: z.string(),
      conditions: z.array(z.object({ id: z.string(), label: z.string() })),
    }),
  ),
});
export type TaxonomyDTO = z.infer<typeof TaxonomyDTO>;

/** Envelope do export em JSON (SPEC §15). Na aba `centers` os itens são o `CenterDetailDTO` completo. */
export const ExportEnvelopeDTO = z.object({
  generatedAt: z.string(),
  filters: DashboardFilters,
  tab: DirectoryTab,
  total: Count,
  items: z.array(z.union([CenterDetailDTO, ProfessionalRowDTO, EquipmentRowDTO])),
});
export type ExportEnvelopeDTO = z.infer<typeof ExportEnvelopeDTO>;
