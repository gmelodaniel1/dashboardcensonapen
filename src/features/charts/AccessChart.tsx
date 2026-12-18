'use client';

import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import { ACCESS_TYPE_LABELS } from '@/domain/taxonomy/labels';
import { pluralize } from '@/lib/format';
import { useDashboardFilters } from '@/lib/url-state';

import { ChartCard } from './ChartCard';
import { ChartEmpty } from './ChartEmpty';
import { ClickableBarChart, type BarDatum } from './ClickableBarChart';
import { CHART_COLORS } from './colors';
import { SrDataTable } from './SrDataTable';

/** Centros por tipo de acesso (SUS, pesquisa, particular, convênio). */
export function AccessChart({ data }: { data: DashboardViewDTO['charts']['byAccess'] }) {
  const { filters, toggle } = useDashboardFilters();

  const bars: BarDatum[] = data.map((a) => ({
    key: a.access,
    label: ACCESS_TYPE_LABELS[a.access],
    value: a.count,
    detail: pluralize(a.count, 'serviço'),
    color: CHART_COLORS.access[a.access],
  }));
  const title = 'Serviços por forma de acesso';
  const isEmpty = bars.every((b) => b.value === 0);

  return (
    <ChartCard title={title} description="Portas de entrada disponíveis · Clique para filtrar">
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
              selected={filters.access ?? []}
              orientation="rows"
              labelWidth={158}
              onToggle={(key) => toggle('access', key as 'SUS_GRATUITO')}
            />
          </div>
          <SrDataTable
            caption={title}
            columns={['Tipo de acesso', 'Serviços']}
            rows={bars.map((b) => [b.label, b.value])}
          />
        </>
      )}
    </ChartCard>
  );
}
