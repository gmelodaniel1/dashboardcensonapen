'use client';

import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import { getCondition } from '@/domain/taxonomy/conditions';
import { pluralize } from '@/lib/format';
import { useDashboardFilters } from '@/lib/url-state';

import { ChartCard } from './ChartCard';
import { ChartEmpty } from './ChartEmpty';
import { ClickableBarChart, type BarDatum } from './ClickableBarChart';
import { SrDataTable } from './SrDataTable';

export function ConditionChart({
  data,
}: {
  data: NonNullable<DashboardViewDTO['charts']['byCondition']>;
}) {
  const { filters, toggle } = useDashboardFilters();

  const bars: BarDatum[] = data.map((item) => ({
    key: item.conditionId,
    label: getCondition(item.conditionId)?.label ?? item.conditionId,
    value: item.count,
    detail: pluralize(item.count, 'serviço'),
  }));
  const title = 'Condições clínicas mais atendidas';
  const isEmpty = bars.length === 0 || bars.every((b) => b.value === 0);

  return (
    <ChartCard title={title} description="Top condições por serviço · Clique para filtrar">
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
              selected={filters.conditions ?? []}
              orientation="rows"
              labelWidth={164}
              onToggle={(key) => toggle('conditions', key)}
            />
          </div>
          <SrDataTable
            caption={title}
            columns={['Condição', 'Serviços']}
            rows={bars.map((b) => [b.label, b.value])}
          />
        </>
      )}
    </ChartCard>
  );
}
