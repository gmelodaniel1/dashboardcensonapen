import type { AreaStatsDTO } from '@/domain/schemas/dtos';
import type { MapMetric } from '@/domain/schemas/filters';
import { pluralize } from '@/lib/format';

/** Abas do mapa (D29): sempre valores absolutos. O padrão é `centers`. */
export const METRIC_TABS: readonly { value: MapMetric; label: string }[] = [
  { value: 'centers', label: 'Centros' },
  { value: 'professionals', label: 'Profissionais' },
  { value: 'equipment', label: 'Equipamentos' },
];

export const METRIC_LABELS: Record<MapMetric, string> = {
  centers: 'Centros',
  professionals: 'Profissionais',
  equipment: 'Equipamentos',
};

/** O número exibido para uma área (UF ou município) no indicador ativo. */
export function metricValue(area: AreaStatsDTO, metric: MapMetric): number {
  switch (metric) {
    case 'centers':
      return area.centers;
    case 'professionals':
      return area.professionals;
    case 'equipment':
      return area.equipmentUnits;
  }
}

/** "12 centros", "31 equipamentos"… (singular/plural conforme o número). */
export function metricPhrase(count: number, metric: MapMetric): string {
  switch (metric) {
    case 'centers':
      return pluralize(count, 'centro');
    case 'professionals':
      return pluralize(count, 'profissional', 'profissionais');
    case 'equipment':
      return pluralize(count, 'equipamento');
  }
}
