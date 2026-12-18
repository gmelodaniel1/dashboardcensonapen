import type { MapMetric } from '@/domain/schemas/filters';
import { formatNumber } from '@/lib/format';

import { METRIC_LABELS } from './metrics';

interface NationalBadgeProps {
  x: number;
  y: number;
  value: number;
  metric: MapMetric;
}

/** Caixa "Brasil" com o total nacional do indicador ativo. */
export function NationalBadge({ x, y, value, metric }: NationalBadgeProps) {
  return (
    <g
      data-testid="national-badge"
      role="img"
      aria-label={`Brasil: ${formatNumber(value)} (${METRIC_LABELS[metric].toLowerCase()})`}
    >
      <rect x={x} y={y} width={150} height={44} rx={8} fill="#0A1A33" />
      <text x={x + 12} y={y + 18} fontSize={11} fill="#CBD5E1">
        🌐 Brasil
      </text>
      <text x={x + 12} y={y + 36} fontSize={16} fontWeight={600} fill="#FFFFFF">
        {formatNumber(value)}
      </text>
    </g>
  );
}
