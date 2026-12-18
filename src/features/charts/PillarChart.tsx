'use client';

import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import { PILLAR_LABELS } from '@/domain/taxonomy/labels';
import { pluralize } from '@/lib/format';
import { useDashboardFilters } from '@/lib/url-state';

import { ChartCard } from './ChartCard';
import { ChartEmpty } from './ChartEmpty';
import { ClickableBarChart, type BarDatum } from './ClickableBarChart';
import { CHART_COLORS } from './colors';
import { SrDataTable } from './SrDataTable';

/** Centros por pilar (Pesquisa, Ensino, Assistência, Inovação), nas cores dos pilares. */
export function PillarChart({ data }: { data: DashboardViewDTO['charts']['byPillar'] }) {
  const { filters, toggle } = useDashboardFilters();

  const bars: BarDatum[] = data.map((p) => ({
    key: p.pillar,
    label: PILLAR_LABELS[p.pillar],
    value: p.count,
    detail: pluralize(p.count, 'serviço'),
    color: CHART_COLORS.pillar[p.pillar],
  }));
  const title = 'Serviços por pilar de atuação';
  const isEmpty = bars.every((b) => b.value === 0);

  return (
    <ChartCard title={title} description="Atividades declaradas · Clique para filtrar">
      {isEmpty ? (
        <ChartEmpty />
      ) : (
        <>
          <div
            role="img"
            aria-label={`${title}. ${bars.map((b) => `${b.label}: ${b.value}`).join('; ')}`}
          >
            <ClickableBarChart
              data={bars}
              selected={filters.pillars ?? []}
              orientation="rows"
              labelWidth={150}
              onToggle={(key) => toggle('pillars', key as 'PESQUISA')}
            />
          </div>
          <SrDataTable
            caption={title}
            columns={['Pilar', 'Serviços']}
            rows={bars.map((b) => [b.label, b.value])}
          />
        </>
      )}
    </ChartCard>
  );
}
