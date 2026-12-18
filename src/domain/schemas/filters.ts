import { z } from 'zod';

import {
  AccessType,
  AgeGroup,
  CenterType,
  LegalNature,
  MacroRegion,
  Modality,
  Pillar,
  Profession,
  ServiceStatus,
  UF,
} from './enums';

/** Filtros do dashboard (SPEC §6). Todos opcionais; arrays vazios nunca são produzidos pelo parse. */
export const DashboardFilters = z.object({
  q: z.string().trim().max(100).optional(),
  regions: z.array(MacroRegion).optional(),
  states: z.array(UF).optional(),
  types: z.array(CenterType).optional(),
  natures: z.array(LegalNature).optional(),
  pillars: z.array(Pillar).optional(),
  modalities: z.array(Modality).optional(),
  /** Ids válidos de `taxonomy/conditions.ts`. */
  conditions: z.array(z.string()).optional(),
  access: z.array(AccessType).optional(),
  professions: z.array(Profession).optional(),
  ageGroups: z.array(AgeGroup).optional(),
  statuses: z.array(ServiceStatus).optional(),
  /** `true` = só membros verificados da Rede NAPeN. */
  verified: z.boolean().optional(),
});
export type DashboardFilters = z.infer<typeof DashboardFilters>;

export const DirectoryTab = z.enum(['centers', 'professionals', 'equipments']);
export type DirectoryTab = z.infer<typeof DirectoryTab>;

/**
 * Ordenações permitidas por aba, no formato `campo:direção` (SPEC §11.3). O primeiro item é o
 * padrão. A UI usa a lista para saber quais colunas são clicáveis; o motor a usa como whitelist.
 */
export const DIRECTORY_SORTS: Record<DirectoryTab, readonly string[]> = {
  centers: ['name:asc', 'name:desc', 'state:asc', 'professionals:desc', 'equipment:desc'],
  professionals: ['name:asc', 'name:desc', 'profession:asc', 'centers:desc'],
  equipments: ['units:desc', 'name:asc', 'manufacturer:asc', 'state:asc'],
};

export const DirectoryQuery = z.object({
  tab: DirectoryTab.default('centers'),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  /** `campo:asc|desc`. A whitelist por aba é aplicada em `parseSort` (T18). */
  sort: z.string().optional(),
});
export type DirectoryQuery = z.infer<typeof DirectoryQuery>;

/** Abas principais de navegação do site (T2). */
export const DashboardView = z.enum(['mapa', 'estatisticas', 'sobre', 'metodologia']);
export type DashboardView = z.infer<typeof DashboardView>;

/** Indicador da aba do mapa (D29). Estado só de apresentação; padrão `centers`. */
export const MapMetric = z.enum(['centers', 'professionals', 'equipment']);
export type MapMetric = z.infer<typeof MapMetric>;
