'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import type { DashboardViewDTO } from '@/domain/schemas/dtos';
import { MACRO_REGION_LABELS, UF_LABELS } from '@/domain/taxonomy/labels';
import { pluralize } from '@/lib/format';
import { useDashboardFilters } from '@/lib/url-state';

import { ChartCard } from './ChartCard';
import { ChartEmpty } from './ChartEmpty';
import { ClickableBarChart, type BarDatum } from './ClickableBarChart';
import { SrDataTable } from './SrDataTable';

type Charts = DashboardViewDTO['charts'];
type Mode = 'region' | 'state';

interface RegionChartProps {
  byRegion: Charts['byRegion'];
  byState: Charts['byState'];
}

/** Centros por região ou por UF (alternância no próprio card). Clicar numa barra alterna o filtro. */
export function RegionChart({ byRegion, byState }: RegionChartProps) {
  const [mode, setMode] = useState<Mode>('region');
  const { filters, toggle } = useDashboardFilters();

  const regionData: BarDatum[] = byRegion.map((r) => ({
    key: r.region,
    label: MACRO_REGION_LABELS[r.region],
    value: r.count,
    detail: pluralize(r.count, 'serviço'),
  }));
  const stateData: BarDatum[] = byState.map((s) => ({
    key: s.uf,
    label: s.uf,
    value: s.count,
    detail: `${UF_LABELS[s.uf]}: ${pluralize(s.count, 'serviço')}`,
  }));

  const data = mode === 'region' ? regionData : stateData;
  const title = mode === 'region' ? 'Serviços por região' : 'Serviços por UF';
  const selected = (mode === 'region' ? filters.regions : filters.states) ?? [];
  const isEmpty = data.every((d) => d.value === 0);

  const tab = (value: Mode, label: string) => (
    <Button
      variant={mode === value ? 'default' : 'outline'}
      size="sm"
      aria-pressed={mode === value}
      onClick={() => setMode(value)}
    >
      {label}
    </Button>
  );

  return (
    <ChartCard
      title={title}
      description="Clique em uma barra para filtrar"
      actions={
        <div className="flex gap-1" role="group" aria-label="Agrupar por">
          {tab('region', 'Região')}
          {tab('state', 'UF')}
        </div>
      }
    >
      {isEmpty ? (
        <ChartEmpty />
      ) : (
        <>
          <div
            role="img"
            aria-label={`${title}. ${data.map((d) => `${d.label}: ${d.value}`).join('; ')}`}
          >
            <ClickableBarChart
              data={data}
              selected={selected}
              orientation={mode === 'region' ? 'columns' : 'rows'}
              onToggle={(key) =>
                mode === 'region'
                  ? toggle('regions', key as 'Norte')
                  : toggle('states', key as 'PE')
              }
            />
          </div>
          <SrDataTable
            caption={title}
            columns={[mode === 'region' ? 'Região' : 'UF', 'Serviços']}
            rows={data.map((d) => [d.label, d.value])}
          />
        </>
      )}
    </ChartCard>
  );
}
