'use client';

import type { MapMetric } from '@/domain/schemas/filters';
import { cn } from '@/lib/cn';

import { METRIC_TABS } from './metrics';

interface MetricTabsProps {
  metric: MapMetric;
  onChange: (metric: MapMetric) => void;
}

/** Abas Centros | Profissionais | Equipamentos. Trocar de aba não faz nova requisição. */
export function MetricTabs({ metric, onChange }: MetricTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Indicador do mapa"
      className="inline-flex rounded-lg bg-navy-950/5 p-0.5"
    >
      {METRIC_TABS.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={metric === tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            'rounded-md px-3 py-1 text-xs font-medium transition-colors',
            metric === tab.value
              ? 'bg-card text-navy-950 shadow-sm'
              : 'text-muted hover:text-navy-950',
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
