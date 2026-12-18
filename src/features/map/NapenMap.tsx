'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { MapDTO } from '@/domain/schemas/dtos';
import type { UF } from '@/domain/schemas/enums';
import type { MapMetric } from '@/domain/schemas/filters';
import { UF_LABELS } from '@/domain/taxonomy/labels';
import { useCenterDrawer, useMapState } from '@/lib/url-state';

import { BrazilLevel } from './BrazilLevel';
import { EDITORIAL_CHOROPLETH_COLORS } from './geo/colors';
import {
  loadMesh as defaultLoader,
  municipalityMeshPath,
  UF_MESH_PATH,
  type MeshLoader,
} from './geo/load-mesh';
import { MapError } from './MapError';
import { MetricTabs } from './MetricTabs';
import { StateLevel } from './StateLevel';
import { useMesh } from './use-mesh';

interface NapenMapProps {
  map: MapDTO;
  /** UFs filtradas (`filters.states`). */
  selectedStates: readonly UF[];
  variant?: 'card' | 'editorial';
  /** Carregador das malhas; os testes injetam malhas locais no lugar do `fetch`. */
  loadMesh?: MeshLoader;
}

const MAP_HEIGHT = 'h-[360px] lg:h-[520px]';

type Focus = NonNullable<MapDTO['focus']>;

interface StateViewProps {
  map: MapDTO;
  focus: Focus;
  metric: MapMetric;
  variant: 'card' | 'editorial';
  ufMesh: Parameters<typeof StateLevel>[0]['ufMesh'];
  loader: MeshLoader;
  onExit: () => void;
  onOpenCenter: (id: string) => void;
}

/** Baixa a malha de municípios da UF sob demanda (com estado de carregamento sobre o mapa). */
function StateView({
  map,
  focus,
  metric,
  variant,
  ufMesh,
  loader,
  onExit,
  onOpenCenter,
}: StateViewProps) {
  const mesh = useMesh(municipalityMeshPath(focus.uf), loader);

  if (mesh.status === 'loading') {
    return (
      <div
        aria-busy="true"
        aria-label={`Carregando municípios de ${UF_LABELS[focus.uf]}`}
        className="relative"
      >
        <Skeleton className={`${MAP_HEIGHT} w-full`} />
        <p className="absolute inset-0 flex items-center justify-center text-sm text-muted">
          Carregando municípios…
        </p>
      </div>
    );
  }
  if (mesh.status === 'error')
    return <MapError onRetry={mesh.retry} message="Não foi possível carregar os municípios." />;

  return (
    <StateLevel
      focus={focus}
      markers={map.markers}
      centersWithoutCoordinates={map.centersWithoutCoordinates}
      metric={metric}
      variant={variant}
      ufMesh={ufMesh}
      municipalityMesh={mesh.topology}
      onExit={onExit}
      onOpenCenter={onOpenCenter}
    />
  );
}

/**
 * Mapa em dois níveis (SPEC §14.6). O nível vem de `map.focus`: nulo → Brasil; preenchido → Estado
 * (zoom = filtro: `states` com exatamente 1 UF).
 */
export function NapenMap({
  map,
  selectedStates,
  variant = 'card',
  loadMesh = defaultLoader,
}: NapenMapProps) {
  const { metric, setMetric, enterState, exitToBrazil } = useMapState();
  const { open: openCenter } = useCenterDrawer();
  const mesh = useMesh(UF_MESH_PATH, loadMesh);

  const body = (
    <>
      {mesh.status === 'loading' && <Skeleton className={`${MAP_HEIGHT} w-full`} />}
      {mesh.status === 'error' && <MapError onRetry={mesh.retry} />}
      {mesh.status === 'ready' && map.focus === null && (
        <BrazilLevel
          map={map}
          metric={metric}
          selectedStates={selectedStates}
          mesh={mesh.topology}
          variant={variant}
          onEnterState={(uf) => void enterState(uf)}
          onOpenCenter={(id) => void openCenter(id)}
        />
      )}
      {mesh.status === 'ready' && map.focus !== null && (
        <StateView
          map={map}
          focus={map.focus}
          metric={metric}
          variant={variant}
          ufMesh={mesh.topology}
          loader={loadMesh}
          onExit={() => void exitToBrazil()}
          onOpenCenter={(id) => void openCenter(id)}
        />
      )}
    </>
  );

  if (variant === 'editorial') {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {map.focus === null ? (
            <div
              aria-label="Escala de intensidade do mapa"
              className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted"
            >
              <span>Menor</span>
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {([1, 2, 3, 4, 5] as const).map((idx) => (
                  <span
                    key={idx}
                    className="h-2.5 w-4 first:rounded-l-xs last:rounded-r-xs"
                    style={{ backgroundColor: EDITORIAL_CHOROPLETH_COLORS[idx] }}
                  />
                ))}
              </span>
              <span>Maior</span>
            </div>
          ) : (
            <span />
          )}
          <MetricTabs metric={metric} onChange={(next) => void setMetric(next)} />
        </div>
        {body}
      </div>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Mapa da rede</CardTitle>
        <MetricTabs metric={metric} onChange={(next) => void setMetric(next)} />
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
