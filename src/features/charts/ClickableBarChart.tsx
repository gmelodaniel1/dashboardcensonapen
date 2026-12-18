'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { formatNumber } from '@/lib/format';

import { CHART_COLORS, DIMMED_OPACITY } from './colors';

export interface BarDatum {
  /** Valor do filtro que o clique alterna (ex.: `Nordeste`, `PE`, `rTMS`). */
  key: string;
  label: string;
  value: number;
  /** Texto extra do tooltip (ex.: "10 centros · 14 unidades"). */
  detail?: string;
  /** Cor própria da barra (pilares, acessos). Sem ela: ciano, ou azul-marinho se selecionada. */
  color?: string;
}

interface ClickableBarChartProps {
  data: readonly BarDatum[];
  selected: readonly string[];
  onToggle: (key: string) => void;
  /** `columns`: barras verticais (poucas categorias). `rows`: horizontais (rótulos longos, rankings). */
  orientation: 'columns' | 'rows';
  labelWidth?: number;
}

function BarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: BarDatum }[];
}) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-navy-950">{datum.label}</p>
      <p className="text-muted">{datum.detail ?? datum.value}</p>
      <p className="mt-1 text-[11px] text-muted">Clique para filtrar</p>
    </div>
  );
}

/** Barras clicáveis: clicar alterna o filtro; a seleção fica destacada e as demais esmaecem. */
export function ClickableBarChart({
  data,
  selected,
  onToggle,
  orientation,
  labelWidth = 124,
}: ClickableBarChartProps) {
  const rows = orientation === 'rows';
  const height = rows ? Math.max(110, data.length * 34 + 16) : 236;
  const anySelected = selected.length > 0;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={[...data]}
        layout={rows ? 'vertical' : 'horizontal'}
        margin={
          rows
            ? { top: 4, right: 38, bottom: 4, left: 4 }
            : { top: 22, right: 12, bottom: 4, left: 0 }
        }
      >
        {!rows && <CartesianGrid vertical={false} stroke="#E7ECEB" strokeDasharray="3 3" />}
        {rows ? (
          <>
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="label"
              width={labelWidth}
              tickLine={false}
              axisLine={false}
              fontSize={12}
              tick={{ fill: '#3A464C' }}
            />
          </>
        ) : (
          <>
            <XAxis
              type="category"
              dataKey="label"
              tickLine={false}
              axisLine={false}
              fontSize={12}
              tick={{ fill: '#3A464C' }}
            />
            <YAxis
              type="number"
              width={32}
              tickLine={false}
              axisLine={false}
              fontSize={11}
              tick={{ fill: '#5A6368' }}
              allowDecimals={false}
            />
          </>
        )}
        <Tooltip content={<BarTooltip />} cursor={{ fill: 'rgba(10, 26, 51, 0.05)' }} />
        <Bar
          dataKey="value"
          radius={4}
          maxBarSize={rows ? 20 : 56}
          cursor="pointer"
          onClick={(_, index) => {
            const datum = data[index];
            if (datum) onToggle(datum.key);
          }}
        >
          {data.map((datum) => {
            const isSelected = selected.includes(datum.key);
            return (
              <Cell
                key={datum.key}
                fill={datum.color ?? (isSelected ? CHART_COLORS.selected : CHART_COLORS.bar)}
                fillOpacity={anySelected && !isSelected ? DIMMED_OPACITY : 1}
              />
            );
          })}
          <LabelList
            dataKey="value"
            content={(labelProps) => {
              const x = Number(labelProps.x ?? 0);
              const y = Number(labelProps.y ?? 0);
              const width = Number(labelProps.width ?? 0);
              const height = Number(labelProps.height ?? 0);
              const formatted = formatNumber(Number(labelProps.value ?? 0));
              if (rows) {
                return (
                  <text
                    x={x + width + 6}
                    y={y + height / 2}
                    dy="0.35em"
                    textAnchor="start"
                    fill="#5A6368"
                    fontSize={11}
                    fontFamily="var(--font-mono)"
                    fontWeight={500}
                  >
                    {formatted}
                  </text>
                );
              }
              return (
                <text
                  x={x + width / 2}
                  y={y - 6}
                  textAnchor="middle"
                  fill="#5A6368"
                  fontSize={11}
                  fontFamily="var(--font-mono)"
                  fontWeight={500}
                >
                  {formatted}
                </text>
              );
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
