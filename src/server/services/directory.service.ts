import 'server-only';

import type {
  CenterSummaryDTO,
  EquipmentRowDTO,
  Paginated,
  ProfessionalRowDTO,
} from '@/domain/schemas/dtos';
import type { DashboardFilters } from '@/domain/schemas/filters';

import { paginate, sortRows } from '../engine/paginate-sort';
import { computeScope } from '../engine/scope';
import { toCenterSummary, toEquipmentRow, toProfessionalRow } from '../engine/projections';
import type { PageQuery, ServiceDeps } from './types';

export interface DirectoryService {
  listCenters(filters: DashboardFilters, query: PageQuery): Promise<Paginated<CenterSummaryDTO>>;
  listProfessionals(
    filters: DashboardFilters,
    query: PageQuery,
  ): Promise<Paginated<ProfessionalRowDTO>>;
  listEquipments(filters: DashboardFilters, query: PageQuery): Promise<Paginated<EquipmentRowDTO>>;
}

/** Remove os `undefined` (um id sem projeção não deveria acontecer, mas o tipo exige tratar). */
const defined = <T>(items: readonly (T | undefined)[]): T[] =>
  items.filter((item): item is T => item !== undefined);

export function createDirectoryService({ loadIndex }: ServiceDeps): DirectoryService {
  return {
    async listCenters(filters, { page, pageSize, sort }) {
      const { index } = await loadIndex();
      const { centerIds } = computeScope(index, filters);
      const rows = defined(centerIds.map((id) => toCenterSummary(index, id)));
      return paginate(sortRows(rows, sort, 'centers'), page, pageSize);
    },

    async listProfessionals(filters, { page, pageSize, sort }) {
      const { index } = await loadIndex();
      const scope = computeScope(index, filters);
      const inScope = new Set(scope.centerIds);
      const rows = defined(
        scope.professionalIds.map((id) => toProfessionalRow(index, id, inScope)),
      );
      return paginate(sortRows(rows, sort, 'professionals'), page, pageSize);
    },

    async listEquipments(filters, { page, pageSize, sort }) {
      const { index } = await loadIndex();
      const { equipmentIds } = computeScope(index, filters);
      const rows = defined(equipmentIds.map((id) => toEquipmentRow(index, id)));
      return paginate(sortRows(rows, sort, 'equipments'), page, pageSize);
    },
  };
}
