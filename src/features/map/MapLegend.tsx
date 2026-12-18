import type { MapMetric } from '@/domain/schemas/filters';
import { pluralize } from '@/lib/format';

import type { Band } from './geo/breaks';
import { CHOROPLETH_COLORS } from './geo/colors';
import { METRIC_LABELS } from './metrics';

interface MapLegendProps {
  bands: readonly Band[];
  metric: MapMetric;
  /** Centros do escopo sem coordenadas (não viram ponto no nível Estado). */
  centersWithoutCoordinates?: number;
  /** Mensagem quando não há nada para colorir (ex.: "Nenhum centro nesta UF"). */
  emptyMessage?: string;
}

export function MapLegend({
  bands,
  metric,
  centersWithoutCoordinates = 0,
  emptyMessage = 'Sem dados para os filtros atuais',
}: MapLegendProps) {
  const onlyZero = bands.every((b) => b.index === 0);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      <span className="font-medium text-navy-950">{METRIC_LABELS[metric]}</span>
      {bands.length === 0 || onlyZero ? (
        <span>{emptyMessage}</span>
      ) : (
        <ul
          className="flex flex-wrap items-center gap-x-3 gap-y-1"
          aria-label={`Legenda: ${METRIC_LABELS[metric]}`}
        >
          {bands.map((band) => (
            <li key={band.index} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block size-3 rounded-sm border border-border"
                style={{ backgroundColor: CHOROPLETH_COLORS[band.colorIndex] }}
              />
              {band.label}
            </li>
          ))}
        </ul>
      )}
      {centersWithoutCoordinates > 0 && (
        <span>{pluralize(centersWithoutCoordinates, 'centro')} sem coordenadas</span>
      )}
    </div>
  );
}
