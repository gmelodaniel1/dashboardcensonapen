import 'server-only';

import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import type { DashboardFilters } from '@/domain/schemas/filters';
import { countActiveFilters } from '@/domain/filters/parse';

import { computeCharts } from '../engine/charts';
import { computeFacets } from '../engine/facets';
import { computeKpis } from '../engine/kpis';
import { computeMap } from '../engine/map';
import { computeRecentCenters } from '../engine/projections';
import { computeScope } from '../engine/scope';
import type { ServiceDeps } from './types';

export interface DashboardService {
  getDashboard(filters: DashboardFilters): Promise<DashboardViewDTO>;
}

export function createDashboardService({
  loadIndex,
  now = () => new Date(),
}: ServiceDeps): DashboardService {
  return {
    async getDashboard(filters) {
      const { index, snapshot } = await loadIndex();
      const scope = computeScope(index, filters);

      const publicCenterCount = scope.centerIds.filter(
        (id) => index.centers.get(id)?.publicOnMap !== false,
      ).length;

      return {
        meta: {
          generatedAt: now().toISOString(),
          datasetVersion: snapshot.version,
          dataUpdatedAt: snapshot.updatedAt,
          dataStale: snapshot.dataStale,
          appliedFilters: filters,
          activeFilterCount: countActiveFilters(filters),
          scopeCounts: {
            centers: publicCenterCount,
            professionals: scope.professionalIds.length,
            equipments: scope.equipmentIds.length,
          },
        },
        kpis: computeKpis(index, scope),
        facets: computeFacets(index, filters),
        charts: computeCharts(index, scope),
        map: computeMap(index, filters),
        recentCenters: computeRecentCenters(index, scope),
      };
    },
  };
}
