'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { Topology } from 'topojson-specification';

import type { MapDTO } from '@/domain/schemas/dtos';
import type { UF } from '@/domain/schemas/enums';
import type { MapMetric } from '@/domain/schemas/filters';
import { UF_LABELS } from '@/domain/taxonomy/labels';
import { UF_TABLE } from '@/domain/taxonomy/uf';
import { pluralize } from '@/lib/format';

import { CalloutLabels, type CalloutItem } from './CalloutLabels';
import { CenterDots } from './CenterDots';
import { bandOf, computeBands } from './geo/breaks';
import {
  CHOROPLETH_COLORS,
  DOT_COLORS,
  EDITORIAL_CHOROPLETH_COLORS,
  EDITORIAL_MAP_COLORS,
  MAP_COLORS,
  textColorOn,
} from './geo/colors';
import { createGeometry, meshFeatures } from './geo/projection';
import { MapLegend } from './MapLegend';
import { MapTooltipCard } from './MapTooltipCard';
import { metricPhrase, metricValue } from './metrics';
import { NationalBadge } from './NationalBadge';

const VIEW_WIDTH = 900;
const VIEW_HEIGHT = 620;
const MAP_BOX: [number, number, number, number] = [10, 10, 710, 610];
const MAP_BOX_EDITORIAL: [number, number, number, number] = [24, 16, 876, 604];
const CALLOUT_X = 735;
const CALLOUT_TOP = 24;

const EDITORIAL_CAPITALS: readonly {
  name: string;
  lng: number;
  lat: number;
  dx: number;
  dy: number;
}[] = [
  { name: 'Manaus', lng: -60.0217, lat: -3.119, dx: 0, dy: -11 },
  { name: 'Belém', lng: -48.5044, lat: -1.4558, dx: 9, dy: -9 },
  { name: 'Fortaleza', lng: -38.5267, lat: -3.7319, dx: 11, dy: -6 },
  { name: 'Recife', lng: -34.877, lat: -8.0476, dx: 12, dy: 2 },
  { name: 'Salvador', lng: -38.5014, lat: -12.9714, dx: 12, dy: 4 },
  { name: 'Brasília', lng: -47.9292, lat: -15.7801, dx: -10, dy: -10 },
  { name: 'Belo Horizonte', lng: -43.9378, lat: -19.9208, dx: 15, dy: -8 },
  { name: 'Rio de Janeiro', lng: -43.1729, lat: -22.9068, dx: 15, dy: 10 },
  { name: 'São Paulo', lng: -46.6333, lat: -23.5505, dx: -16, dy: 15 },
  { name: 'Curitiba', lng: -49.2733, lat: -25.4284, dx: -16, dy: 12 },
  { name: 'Porto Alegre', lng: -51.2177, lat: -30.0346, dx: 14, dy: 6 },
];

interface BrazilLevelProps {
  map: MapDTO;
  metric: MapMetric;
  /** UFs filtradas na barra lateral. Com 2 ou mais, as demais ficam esmaecidas. */
  selectedStates: readonly UF[];
  mesh: Topology;
  variant?: 'card' | 'editorial';
  onEnterState: (uf: UF) => void;
  onOpenCenter?: (id: string) => void;
}

type PointerKind = 'mouse' | 'touch' | 'pen';

/** Nível Brasil do mapa (SPEC §14.6): UFs coloridas pelo indicador, rótulos, caixas laterais e cartão. */
export function BrazilLevel({
  map,
  metric,
  selectedStates,
  mesh,
  variant = 'card',
  onEnterState,
  onOpenCenter,
}: BrazilLevelProps) {
  const [active, setActive] = useState<UF | null>(null);
  const [touchMode, setTouchMode] = useState(false);
  const pointerKind = useRef<PointerKind>('mouse');
  const isEditorial = variant === 'editorial';

  const ufFeatures = useMemo(() => meshFeatures<{ sigla: UF }>(mesh, 'uf'), [mesh]);
  const { path, projection } = useMemo(
    () => createGeometry(ufFeatures, isEditorial ? MAP_BOX_EDITORIAL : MAP_BOX),
    [ufFeatures, isEditorial],
  );

  const stateByUf = useMemo(() => new Map(map.states.map((s) => [s.uf, s])), [map.states]);
  const bands = useMemo(
    () => computeBands(map.states.map((s) => metricValue(s, metric))),
    [map.states, metric],
  );

  const sumOfProfessionals = map.states.reduce((sum, s) => sum + s.professionals, 0);
  const hasMultiStatePeople = sumOfProfessionals > map.national.professionals;

  const focusSet = selectedStates.length >= 2 ? new Set<UF>(selectedStates) : null;
  const isDimmed = (uf: UF): boolean => focusSet !== null && !focusSet.has(uf);

  const calloutSet = useMemo(
    () => new Set(UF_TABLE.filter((u) => u.callout).map((u) => u.code)),
    [],
  );

  const items = ufFeatures.flatMap((feature) => {
    const uf = feature.properties.sigla;
    const state = stateByUf.get(uf);
    if (!state) return [];
    const value = metricValue(state, metric);
    const centroid = path.centroid(feature as never);
    return [
      {
        uf,
        state,
        value,
        band: bandOf(value, bands),
        centroid: centroid as [number, number],
        d: path(feature as never) ?? '',
      },
    ];
  });

  const callouts: CalloutItem[] = items
    .filter((i) => calloutSet.has(i.uf))
    .map((i) => ({ uf: i.uf, centroid: i.centroid, value: i.value, band: i.band }));

  const enter = (uf: UF) => {
    setActive(null);
    onEnterState(uf);
  };

  const activeState = active ? stateByUf.get(active) : undefined;
  const activeItem = active ? items.find((item) => item.uf === active) : undefined;

  const onKey = (event: KeyboardEvent, uf: UF) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      enter(uf);
    }
  };

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setActive(null);
      }}
    >
      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        className={
          isEditorial
            ? 'h-[300px] w-full sm:h-[400px] lg:h-[520px]'
            : 'h-[360px] w-full lg:h-[520px]'
        }
        role="group"
        aria-label="Mapa do Brasil por UF"
      >
        {items.map(({ uf, value, band, d }) => {
          const palette = isEditorial ? EDITORIAL_CHOROPLETH_COLORS : CHOROPLETH_COLORS;
          const color = palette[band?.colorIndex ?? 0];
          const baseStroke = isEditorial ? EDITORIAL_MAP_COLORS.stroke : MAP_COLORS.stroke;
          return (
            <path
              key={uf}
              d={d}
              role="button"
              tabIndex={0}
              aria-label={`${UF_LABELS[uf]}: ${metricPhrase(value, metric)}`}
              data-uf={uf}
              fill={color}
              stroke={baseStroke}
              strokeWidth={isEditorial ? 1 : 1.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              opacity={isDimmed(uf) ? MAP_COLORS.dimmedOpacity : 1}
              className="cursor-pointer outline-none focus-visible:stroke-navy-950"
              onPointerDown={(event) => {
                pointerKind.current = event.pointerType as PointerKind;
              }}
              onMouseEnter={() => {
                if (pointerKind.current !== 'touch') setActive(uf);
              }}
              onMouseLeave={() => {
                if (pointerKind.current !== 'touch') setActive(null);
              }}
              onFocus={() => setActive(uf)}
              onBlur={() => setActive((current) => (current === uf ? null : current))}
              onKeyDown={(event) => onKey(event, uf)}
              onClick={() => {
                // Toque: o 1º toque só mostra o cartão ("Ver estado"); o 2º entra.
                if (pointerKind.current === 'touch' && active !== uf) {
                  setTouchMode(true);
                  setActive(uf);
                  return;
                }
                enter(uf);
              }}
            >
              <title>{`${UF_LABELS[uf]}: ${metricPhrase(value, metric)}`}</title>
            </path>
          );
        })}

        {/* Contorno da UF ativa desenhado por cima de todas as vizinhas para nunca ter bordas encobertas. */}
        {activeItem && (
          <path
            d={activeItem.d}
            fill="none"
            stroke={isEditorial ? EDITORIAL_MAP_COLORS.strokeActive : MAP_COLORS.strokeActive}
            strokeWidth={1.75}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            pointerEvents="none"
            aria-hidden="true"
          />
        )}

        {isEditorial ? (
          <>
            <CenterDots
              markers={map.markers}
              projection={projection}
              scale={1}
              radius={4.5}
              onOpenCenter={onOpenCenter ?? (() => {})}
            />
            {EDITORIAL_CAPITALS.map((cap) => {
              const pt = projection([cap.lng, cap.lat]);
              if (!pt) return null;
              return (
                <text
                  key={cap.name}
                  x={pt[0] + cap.dx}
                  y={pt[1] + cap.dy}
                  textAnchor={cap.dx < 0 ? 'end' : cap.dx === 0 ? 'middle' : 'start'}
                  dominantBaseline="middle"
                  fontSize={11}
                  fontWeight={500}
                  fill="#2C3A40"
                  stroke="#F7F8F7"
                  strokeWidth={3.5}
                  paintOrder="stroke"
                  pointerEvents="none"
                  aria-hidden="true"
                  className="hidden sm:block"
                >
                  {cap.name}
                </text>
              );
            })}
          </>
        ) : (
          <>
            {/* Rótulos "UF ▪ valor" no centróide (as UFs com caixa lateral não têm rótulo central). */}
            {items
              .filter((i) => !calloutSet.has(i.uf))
              .map(({ uf, value, band, centroid }) => (
                <text
                  key={uf}
                  x={centroid[0]}
                  y={centroid[1]}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={11}
                  fontWeight={600}
                  fill={textColorOn(band?.colorIndex ?? 0)}
                  pointerEvents="none"
                  aria-hidden="true"
                >
                  {uf} ▪ {value}
                </text>
              ))}

            <CalloutLabels
              items={callouts}
              x={CALLOUT_X}
              top={CALLOUT_TOP}
              onActivate={enter}
              onHover={(uf) => setActive(uf)}
            />
            <NationalBadge
              x={CALLOUT_X}
              y={VIEW_HEIGHT - 60}
              value={metricValue(map.national, metric)}
              metric={metric}
            />
          </>
        )}
      </svg>

      {activeState && (
        // No mouse o cartão não captura o ponteiro: ele cobre AC/RR/AP e roubaria o hover.
        <div className={`absolute top-2 left-2 z-10 ${touchMode ? '' : 'pointer-events-none'}`}>
          <MapTooltipCard
            state={activeState}
            multiStateNote={hasMultiStatePeople}
            touch={touchMode}
            onEnter={() => enter(activeState.uf)}
          />
        </div>
      )}

      {isEditorial ? (
        <div
          aria-label="Legenda do mapa por perfil"
          className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-muted"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full"
              style={{ backgroundColor: DOT_COLORS.public }}
            />
            Público &amp; SUS
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full"
              style={{ backgroundColor: DOT_COLORS.private }}
            />
            Privado &amp; Convênio
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full"
              style={{ backgroundColor: DOT_COLORS.academic }}
            />
            Universitário &amp; Pesquisa
          </span>
          <span aria-hidden="true" className="text-border">
            |
          </span>
          <span className="font-mono font-medium text-ink">
            Total: {pluralize(map.national.centers, 'serviço')}
          </span>
        </div>
      ) : (
        <div className="mt-2">
          <MapLegend
            bands={bands}
            metric={metric}
            centersWithoutCoordinates={map.centersWithoutCoordinates}
          />
        </div>
      )}
    </div>
  );
}
