'use client';

import { select } from 'd3-selection';
import {
  zoom as createZoom,
  zoomIdentity,
  zoomTransform,
  type ZoomBehavior,
  type ZoomTransform,
} from 'd3-zoom';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Topology } from 'topojson-specification';

import type { MapDTO } from '@/domain/schemas/dtos';
import type { UF } from '@/domain/schemas/enums';
import type { MapMetric } from '@/domain/schemas/filters';
import { UF_LABELS } from '@/domain/taxonomy/labels';

import { Breadcrumb } from './Breadcrumb';
import { CenterDots } from './CenterDots';
import { bandOf, computeBands } from './geo/breaks';
import {
  CHOROPLETH_COLORS,
  DOT_COLORS,
  EDITORIAL_CHOROPLETH_COLORS,
  EDITORIAL_MAP_COLORS,
  MAP_COLORS,
} from './geo/colors';
import { createGeometry, meshFeatures } from './geo/projection';
import { MapLegend } from './MapLegend';
import { metricPhrase, metricValue } from './metrics';
import { MunicipalityCard } from './MunicipalityCard';
import { ZoomControls } from './ZoomControls';

const VIEW_WIDTH = 900;
const VIEW_HEIGHT = 620;
/** O Brasil inteiro cabe no mesmo retângulo do nível Brasil; o zoom aproxima da UF. */
const MAP_BOX: [number, number, number, number] = [10, 10, 710, 610];
const ZOOM_DURATION_MS = 750;
const ZOOM_STEP = 1.5;
const MAX_SCALE = 60;
const PADDING = 0.1;

type Focus = NonNullable<MapDTO['focus']>;

interface StateLevelProps {
  focus: Focus;
  markers: MapDTO['markers'];
  centersWithoutCoordinates: number;
  metric: MapMetric;
  variant?: 'card' | 'editorial';
  ufMesh: Topology;
  municipalityMesh: Topology;
  onExit: () => void;
  onOpenCenter: (id: string) => void;
}

interface MunicipalityShape {
  cod: string;
  name: string;
  d: string;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}

const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Transformação que enquadra o retângulo `bounds` (em coordenadas do SVG) no centro da tela. */
function fitTransform(bounds: [[number, number], [number, number]]): ZoomTransform {
  const [[x0, y0], [x1, y1]] = bounds;
  const width = Math.max(x1 - x0, 1);
  const height = Math.max(y1 - y0, 1);
  const k = Math.min(MAX_SCALE, (1 - PADDING) * Math.min(VIEW_WIDTH / width, VIEW_HEIGHT / height));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  return zoomIdentity.translate(VIEW_WIDTH / 2 - k * cx, VIEW_HEIGHT / 2 - k * cy).scale(k);
}

interface MunicipalityPathProps {
  shape: MunicipalityShape;
  fill: string;
  stroke: string;
  label: string;
  hasCenters: boolean;
  /** Hover/foco: mostra o cartão (a menos que um cartão esteja fixado). */
  onActivate: (cod: string) => void;
  /** Clique/Enter: FIXA o cartão, para dar tempo de usar os botões dele. */
  onPin: (cod: string) => void;
}

/** Um `<path>` por município; memorizado para o desenho de ~850 municípios (MG) não pesar. */
const MunicipalityPath = memo(function MunicipalityPath({
  shape,
  fill,
  stroke,
  label,
  hasCenters,
  onActivate,
  onPin,
}: MunicipalityPathProps) {
  return (
    <path
      d={shape.d}
      data-cod={shape.cod}
      role="button"
      // Só os municípios COM centro entram na ordem de tabulação (MG tem ~850 municípios).
      tabIndex={hasCenters ? 0 : -1}
      aria-label={label}
      fill={fill}
      stroke={stroke}
      strokeWidth={0.6}
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      className="outline-none focus-visible:stroke-navy-950"
      onMouseEnter={() => onActivate(shape.cod)}
      onFocus={() => onActivate(shape.cod)}
      onClick={() => onPin(shape.cod)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onPin(shape.cod);
        }
      }}
    />
  );
});

/** Nível Estado (SPEC §14.6): zoom animado na UF, municípios coloridos e pontos dos centros. */
export function StateLevel({
  focus,
  markers,
  centersWithoutCoordinates,
  metric,
  variant = 'card',
  ufMesh,
  municipalityMesh,
  onExit,
  onOpenCenter,
}: StateLevelProps) {
  const isEditorial = variant === 'editorial';
  const palette = isEditorial ? EDITORIAL_CHOROPLETH_COLORS : CHOROPLETH_COLORS;
  const svgRef = useRef<SVGSVGElement>(null);
  const behaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);
  const [activeCod, setActiveCod] = useState<string | null>(null);
  // Cartão fixado por clique: o ponteiro pode ir até ele (passando por outros municípios) sem trocá-lo.
  const pinnedRef = useRef(false);
  const activate = useCallback((cod: string) => {
    if (!pinnedRef.current) setActiveCod(cod);
  }, []);
  const pin = useCallback((cod: string) => {
    pinnedRef.current = true;
    setActiveCod(cod);
  }, []);
  const closeCard = useCallback(() => {
    pinnedRef.current = false;
    setActiveCod(null);
  }, []);

  const ufFeatures = useMemo(() => meshFeatures<{ sigla: UF }>(ufMesh, 'uf'), [ufMesh]);
  const municipalityFeatures = useMemo(
    () => meshFeatures<{ cod: string; nome: string }>(municipalityMesh, 'municipios'),
    [municipalityMesh],
  );
  const { path, projection } = useMemo(() => createGeometry(ufFeatures, MAP_BOX), [ufFeatures]);

  const focusedUfOutline = useMemo(() => {
    const feature = ufFeatures.find((f) => f.properties.sigla === focus.uf);
    return feature ? (path(feature as never) ?? '') : '';
  }, [ufFeatures, path, focus.uf]);
  const otherStates = useMemo(
    () =>
      ufFeatures
        .filter((f) => f.properties.sigla !== focus.uf)
        .map((f) => ({ uf: f.properties.sigla, d: path(f as never) ?? '' })),
    [ufFeatures, path, focus.uf],
  );
  const shapes = useMemo<MunicipalityShape[]>(
    () =>
      municipalityFeatures.map((f) => ({
        cod: f.properties.cod,
        name: f.properties.nome,
        d: path(f as never) ?? '',
      })),
    [municipalityFeatures, path],
  );

  const target = useMemo(() => {
    const collection = { type: 'FeatureCollection', features: municipalityFeatures } as never;
    return fitTransform(path.bounds(collection));
  }, [municipalityFeatures, path]);

  // ── zoom (d3-zoom: arrastar, pinça e botões) ──────────────────────────────────
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const behavior = createZoom<SVGSVGElement, unknown>()
      .extent([
        [0, 0],
        [VIEW_WIDTH, VIEW_HEIGHT],
      ])
      .scaleExtent([1, MAX_SCALE])
      // A roda só dá zoom com Ctrl/⌘ pressionado (senão ela rolaria a página); arrastar sempre funciona.
      .filter((event: Event) => {
        // Eventos sem `view` só existem em ambientes de teste; no navegador ele sempre vem preenchido.
        if (!(event as UIEvent).view) return false;
        return event.type === 'wheel'
          ? (event as WheelEvent).ctrlKey || (event as WheelEvent).metaKey
          : !(event as MouseEvent).button;
      })
      .on('zoom', (event: { transform: ZoomTransform }) => setTransform(event.transform));
    behaviorRef.current = behavior;
    select(svg).call(behavior).on('dblclick.zoom', null);
    return () => {
      select(svg).on('.zoom', null);
      behaviorRef.current = null;
    };
  }, []);

  // Aproxima da UF (750 ms; sem animação com `prefers-reduced-motion`).
  useEffect(() => {
    const svg = svgRef.current;
    const behavior = behaviorRef.current;
    if (!svg || !behavior) return;
    const selection = select(svg);
    const from = zoomTransform(svg);

    if (prefersReducedMotion()) {
      selection.call(behavior.transform, target);
      return;
    }

    let frame = 0;
    let start: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const t = easeInOut(Math.min(1, (now - start) / ZOOM_DURATION_MS));
      const k = from.k + (target.k - from.k) * t;
      const x = from.x + (target.x - from.x) * t;
      const y = from.y + (target.y - from.y) * t;
      selection.call(behavior.transform, zoomIdentity.translate(x, y).scale(k));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  const zoomBy = (factor: number) => {
    const svg = svgRef.current;
    const behavior = behaviorRef.current;
    if (svg && behavior) select(svg).call(behavior.scaleBy, factor);
  };

  // ── Esc: fecha o cartão; sem cartão, volta ao Brasil ──────────────────────────
  const activeRef = useRef(activeCod);
  useEffect(() => {
    activeRef.current = activeCod;
  }, [activeCod]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="dialog"]')) return; // o drawer do centro trata o seu próprio Esc
      if (activeRef.current !== null) closeCard();
      else onExit();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onExit, closeCard]);

  // ── dados por município ───────────────────────────────────────────────────────
  const byCod = useMemo(
    () => new Map(focus.municipalities.map((m) => [m.ibgeCode, m])),
    [focus.municipalities],
  );
  const bands = useMemo(
    () => computeBands(focus.municipalities.map((m) => metricValue(m, metric))),
    [focus.municipalities, metric],
  );

  const stateMarkers = markers.filter((m) => m.stateCode === focus.uf);
  const activeShape = shapes.find((s) => s.cod === activeCod);
  const activeData = activeCod === null ? undefined : byCod.get(activeCod);

  return (
    <div
      className="flex flex-col gap-2"
      onMouseLeave={() => {
        if (!pinnedRef.current) setActiveCod(null);
      }}
    >
      <Breadcrumb stateName={UF_LABELS[focus.uf]} onBack={onExit} compact={isEditorial} />

      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          className={
            isEditorial
              ? 'h-[320px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[400px] lg:h-[520px]'
              : 'h-[360px] w-full cursor-grab touch-none active:cursor-grabbing lg:h-[520px]'
          }
          role="group"
          aria-label={`Mapa de ${UF_LABELS[focus.uf]} por município`}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeCard(); // clicar no fundo fecha o cartão
          }}
        >
          <g data-testid="zoom-group" transform={transform.toString()}>
            {otherStates.map(({ uf, d }) => (
              <path
                key={uf}
                d={d}
                data-dimmed-uf={uf}
                fill={palette[0]}
                stroke={isEditorial ? EDITORIAL_MAP_COLORS.stroke : MAP_COLORS.stroke}
                strokeWidth={0.8}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                opacity={isEditorial ? 0.35 : MAP_COLORS.dimmedOpacity}
                pointerEvents="none"
              />
            ))}
            {shapes.map((shape) => {
              const data = byCod.get(shape.cod);
              const band = data ? bandOf(metricValue(data, metric), bands) : undefined;
              return (
                <MunicipalityPath
                  key={shape.cod}
                  shape={shape}
                  fill={isEditorial && !band ? '#E8EEEC' : palette[band?.colorIndex ?? 0]}
                  stroke={
                    isEditorial ? EDITORIAL_MAP_COLORS.strokeMunicipality : MAP_COLORS.stroke
                  }
                  label={
                    data
                      ? `${shape.name}: ${metricPhrase(metricValue(data, metric), metric)}`
                      : `${shape.name}: nenhum centro mapeado`
                  }
                  hasCenters={data !== undefined}
                  onActivate={activate}
                  onPin={pin}
                />
              );
            })}
            {isEditorial && focusedUfOutline !== '' && (
              <path
                d={focusedUfOutline}
                fill="none"
                stroke={EDITORIAL_MAP_COLORS.stroke}
                strokeWidth={1.25}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
                aria-hidden="true"
              />
            )}
            {activeShape && (
              <path
                d={activeShape.d}
                fill="none"
                stroke={MAP_COLORS.strokeActive}
                strokeWidth={1.5}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
                aria-hidden="true"
              />
            )}
            <CenterDots
              markers={stateMarkers}
              projection={projection}
              scale={transform.k}
              onOpenCenter={onOpenCenter}
            />
          </g>
        </svg>

        <div className="absolute top-2 right-2 z-10">
          <ZoomControls
            onZoomIn={() => zoomBy(ZOOM_STEP)}
            onZoomOut={() => zoomBy(1 / ZOOM_STEP)}
          />
        </div>

        {activeShape && (
          <div className="absolute top-2 left-2 z-10">
            <MunicipalityCard
              name={activeShape.name}
              data={activeData}
              onOpenCenter={onOpenCenter}
            />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {isEditorial && (
          <div
            aria-label="Legenda do mapa por perfil"
            className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-muted"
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
          </div>
        )}
        <MapLegend
          bands={bands}
          metric={metric}
          centersWithoutCoordinates={centersWithoutCoordinates}
          emptyMessage="Nenhum centro nesta UF"
        />
      </div>
    </div>
  );
}
