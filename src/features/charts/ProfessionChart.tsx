'use client';

import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import type { Profession } from '@/domain/schemas/enums';
import { PROFESSION_LABELS } from '@/domain/taxonomy/labels';
import { pluralize } from '@/lib/format';
import { useDashboardFilters } from '@/lib/url-state';

import { ChartCard } from './ChartCard';
import { ChartEmpty } from './ChartEmpty';
import { ClickableBarChart, type BarDatum } from './ClickableBarChart';
import { SrDataTable } from './SrDataTable';

export function ProfessionChart({
  data,
}: {
  data: NonNullable<DashboardViewDTO['charts']['byProfession']>;
}) {
  const { filters, toggle } = useDashboardFilters();

  const bars: BarDatum[] = data.map((item) => ({
    key: item.profession,
    label: PROFESSION_LABELS[item.profession],
    value: item.count,
    detail: pluralize(item.count, 'serviço'),
  }));
  const title = 'Profissões aplicadoras';
  const isEmpty = bars.length === 0 || bars.every((b) => b.value === 0);

  return (
    <ChartCard
      title={title}
      description="Serviços com cada categoria profissional · Clique para filtrar"
    >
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
              selected={filters.professions ?? []}
              orientation="rows"
              labelWidth={152}
              onToggle={(key) => toggle('professions', key as Profession)}
            />
          </div>
          <SrDataTable
            caption={title}
            columns={['Profissão', 'Serviços']}
            rows={bars.map((b) => [b.label, b.value])}
          />
        </>
      )}
    </ChartCard>
  );
}
