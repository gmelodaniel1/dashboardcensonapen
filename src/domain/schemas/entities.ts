import { z } from 'zod';

import {
  AcademicTitle,
  AccessType,
  AffiliationRole,
  AgeGroup,
  AnvisaStatus,
  CenterType,
  EquipmentPurpose,
  LegalNature,
  Modality,
  Pillar,
  Profession,
  ServiceStatus,
  UF,
} from './enums';

// Formas NORMALIZADAS devolvidas pelo repositório (SPEC §4). Nenhuma entidade embute outra:
// as relações são feitas por `id`. Sintaxe do Zod 4 (IMPLEMENTATION_PLAN §5.1).

const Id = z.string().min(1);

export const Center = z.object({
  id: Id,
  name: z.string().min(1),
  acronym: z.string().min(1).optional(),
  institutionName: z.string().min(1),
  type: CenterType,
  legalNature: LegalNature,
  /** Pilares / atividades declarados pelo serviço. */
  declaredPillars: z.array(Pillar),
  location: z.object({
    address: z.string().min(1).optional(),
    cep: z.string().min(1).optional(),
    city: z.string().min(1),
    /** Código IBGE do município, 7 dígitos (D30): liga o centro ao desenho do município. */
    cityIbgeCode: z.string().regex(/^\d{7}$/),
    /** A região é DERIVADA (`taxonomy/uf.ts`). */
    stateCode: UF,
    /** Ausente = centro sem geocodificação ou não autorizado no mapa público. */
    coordinates: z
      .object({
        lat: z.number().min(-34).max(6),
        lng: z.number().min(-74).max(-28),
      })
      .optional(),
  }),
  contact: z.object({
    email: z.email().optional(),
    phone: z.string().optional(),
    website: z.url().optional(),
    instagram: z
      .string()
      .regex(/^@[\w.]{1,30}$/)
      .optional(),
  }),
  isVerifiedMember: z.boolean(),
  /** LGPD (III Censo): `false` entra só em agregados (KPIs, gráficos, coroplético); oculto no mapa/diretório. */
  publicOnMap: z.boolean().optional(),
  /** O limite superior (ano corrente) é checado em `validateDataset`, que recebe `now`. */
  joinedYear: z.number().int().min(2015).optional(),
  /** Campos agregados do III Censo NAPeN (1 linha = 1 serviço). */
  applicatorsCount: z.number().int().min(0).optional(),
  equipmentCount: z.number().int().min(0).optional(),
  modalities: z.array(Modality).optional(),
  professions: z.array(Profession).optional(),
  conditionIds: z.array(z.string()).optional(),
  accessTypes: z.array(AccessType).optional(),
  ageGroups: z.array(AgeGroup).optional(),
  status: ServiceStatus.optional(),
  startedYear: z.number().int().min(1980).optional(),
  neuromodulationShare: z.string().optional(),
  respondedBefore: z.boolean().optional(),
  linkedToIes: z.boolean().optional(),
  updatedAt: z.iso.datetime(),
});
export type Center = z.infer<typeof Center>;

export const Professional = z.object({
  id: Id,
  fullName: z.string().min(1),
  title: AcademicTitle,
  profession: Profession,
  specialties: z.array(z.string().min(1)),
  lattesUrl: z
    .string()
    .regex(/^https?:\/\/lattes\.cnpq\.br\/\d{16}$/)
    .optional(),
  orcid: z
    .string()
    .regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/)
    .optional(),
});
export type Professional = z.infer<typeof Professional>;

export const CenterAffiliation = z.object({
  centerId: Id,
  professionalId: Id,
  role: AffiliationRole,
});
export type CenterAffiliation = z.infer<typeof CenterAffiliation>;

export const Equipment = z.object({
  id: Id,
  centerId: Id,
  name: z.string().min(1),
  manufacturer: z.string().min(1),
  modalities: z.array(Modality).min(1),
  /** 0 = cadastrado, mas indisponível. */
  quantity: z.number().int().min(0),
  anvisaStatus: AnvisaStatus,
  purposes: z.array(EquipmentPurpose).min(1),
});
export type Equipment = z.infer<typeof Equipment>;

export const ServiceOffering = z.object({
  id: Id,
  centerId: Id,
  name: z.string().min(1),
  pillar: Pillar,
  /** Ids de `taxonomy/conditions.ts` (a existência é checada em `validateDataset`). */
  conditionIds: z.array(z.string()),
  modalitiesUsed: z.array(Modality),
  /** Pode ser `[]` (serviços de ENSINO/INOVACAO). */
  accessTypes: z.array(AccessType),
});
export type ServiceOffering = z.infer<typeof ServiceOffering>;

export const NapenDataset = z.object({
  centers: z.array(Center),
  professionals: z.array(Professional),
  affiliations: z.array(CenterAffiliation),
  equipments: z.array(Equipment),
  services: z.array(ServiceOffering),
});
export type NapenDataset = z.infer<typeof NapenDataset>;
