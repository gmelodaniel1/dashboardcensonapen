'use client';

import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import { MODALITY_LABELS } from '@/domain/taxonomy/labels';
import { pluralize } from '@/lib/format';
import { useDashboardFilters } from '@/lib/url-state';

import { ChartCard } from './ChartCard';
import { ChartEmpty } from './ChartEmpty';
import { ClickableBarChart, type BarDatum } from './ClickableBarChart';
import { SrDataTable } from './SrDataTable';

/** Ranking de modalidades: barras horizontais, na ordem recebida (já decrescente por centros). */
export function ModalityRanking({ data }: { data: DashboardViewDTO['charts']['modalityRanking'] }) {
  const { filters, toggle } = useDashboardFilters();

  const bars: BarDatum[] = data.map((m) => ({
    key: m.modality,
    label: MODALITY_LABELS[m.modality],
    value: m.centers,
    detail: `${pluralize(m.centers, 'serviço')} · ${pluralize(m.units, 'unidade')}`,
  }));
  const title = 'Modalidades mais utilizadas';
  const isEmpty = bars.length === 0 || bars.every((b) => b.value === 0);

  return (
    <ChartCard title={title} description="Serviços por técnica · Clique para filtrar">
      {isEmpty ? (
        <ChartEmpty />
      ) : (
        <>
          <div
            role="img"
            aria-label={`${title}. ${bars.map((b) => `${b.label}: ${b.value} serviços`).join('; ')}`}
          >
            <ClickableBarChart
              data={bars}
              selected={filters.modalities ?? []}
              orientation="rows"
              labelWidth={158}
              onToggle={(key) => toggle('modalities', key as 'tDCS')}
            />
          </div>
          <SrDataTable
            caption={title}
            columns={['Modalidade', 'Serviços', 'Unidades']}
            rows={data.map((m) => [MODALITY_LABELS[m.modality], m.centers, m.units])}
          />
        </>
      )}
    </ChartCard>
  );
}
