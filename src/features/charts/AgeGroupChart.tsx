'use client';

import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import type { AgeGroup } from '@/domain/schemas/enums';
import { AGE_GROUP_LABELS } from '@/domain/taxonomy/labels';
import { pluralize } from '@/lib/format';
import { useDashboardFilters } from '@/lib/url-state';

import { ChartCard } from './ChartCard';
import { ChartEmpty } from './ChartEmpty';
import { ClickableBarChart, type BarDatum } from './ClickableBarChart';
import { SrDataTable } from './SrDataTable';

export function AgeGroupChart({
  data,
}: {
  data: NonNullable<DashboardViewDTO['charts']['byAgeGroup']>;
}) {
  const { filters, toggle } = useDashboardFilters();

  const bars: BarDatum[] = data.map((item) => ({
    key: item.ageGroup,
    label: AGE_GROUP_LABELS[item.ageGroup],
    value: item.count,
    detail: pluralize(item.count, 'serviço'),
  }));
  const title = 'Faixas etárias atendidas';
  const isEmpty = bars.length === 0 || bars.every((b) => b.value === 0);

  return (
    <ChartCard title={title} description="Público atendido · Clique para filtrar">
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
              selected={filters.ageGroups ?? []}
              orientation="rows"
              labelWidth={176}
              onToggle={(key) => toggle('ageGroups', key as AgeGroup)}
            />
          </div>
          <SrDataTable
            caption={title}
            columns={['Faixa etária', 'Serviços']}
            rows={bars.map((b) => [b.label, b.value])}
          />
        </>
      )}
    </ChartCard>
  );
}
