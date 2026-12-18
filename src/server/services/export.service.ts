import 'server-only';

import type { CenterDetailDTO, EquipmentRowDTO, ProfessionalRowDTO } from '@/domain/schemas/dtos';
import type { DashboardFilters, DirectoryTab } from '@/domain/schemas/filters';

import { centersToCsv, equipmentsToCsv, professionalsToCsv } from '../engine/export/columns';
import { toExportJson } from '../engine/export/json';
import { sortRows } from '../engine/paginate-sort';
import { computeScope } from '../engine/scope';
import {
  toCenterDetail,
  toCenterSummary,
  toEquipmentRow,
  toProfessionalRow,
} from '../engine/projections';
import type { ServiceDeps } from './types';

export type ExportFormat = 'csv' | 'json';

export interface ExportFile {
  filename: string;
  contentType: string;
  body: string;
}

export interface ExportService {
  /** Exporta a aba inteira com todos os filtros (sem paginação), na ordenação padrão da aba. */
  export(filters: DashboardFilters, tab: DirectoryTab, format: ExportFormat): Promise<ExportFile>;
}

const CONTENT_TYPES: Record<ExportFormat, string> = {
  csv: 'text/csv; charset=utf-8',
  json: 'application/json; charset=utf-8',
};

const defined = <T>(items: readonly (T | undefined)[]): T[] =>
  items.filter((item): item is T => item !== undefined);

export function createExportService({
  loadIndex,
  now = () => new Date(),
}: ServiceDeps): ExportService {
  return {
    async export(filters, tab, format) {
      const { index } = await loadIndex();
      const scope = computeScope(index, filters);
      const generatedAt = now();

      let csv: () => string;
      let items: (CenterDetailDTO | ProfessionalRowDTO | EquipmentRowDTO)[];

      if (tab === 'centers') {
        const sorted = sortRows(
          defined(scope.centerIds.map((id) => toCenterSummary(index, id))),
          undefined,
          'centers',
        );
        const details = defined(sorted.map((c) => toCenterDetail(index, c.id)));
        items = details;
        csv = () => centersToCsv(details);
      } else if (tab === 'professionals') {
        const inScope = new Set(scope.centerIds);
        const rows = sortRows(
          defined(scope.professionalIds.map((id) => toProfessionalRow(index, id, inScope))),
          undefined,
          'professionals',
        );
        items = rows;
        csv = () => professionalsToCsv(rows);
      } else {
        const rows = sortRows(
          defined(scope.equipmentIds.map((id) => toEquipmentRow(index, id))),
          undefined,
          'equipments',
        );
        items = rows;
        csv = () => equipmentsToCsv(rows);
      }

      const date = generatedAt.toISOString().slice(0, 10);
      return {
        filename: `napen-${tab}-${date}.${format}`,
        contentType: CONTENT_TYPES[format],
        body:
          format === 'csv'
            ? csv()
            : JSON.stringify(
                toExportJson({ generatedAt: generatedAt.toISOString(), filters, tab, items }),
                null,
                2,
              ),
      };
    },
  };
}
