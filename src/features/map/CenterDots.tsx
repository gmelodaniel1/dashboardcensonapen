'use client';

import type { GeoProjection } from 'd3-geo';

import type { CenterMarkerDTO } from '@/domain/schemas/dtos';

import { DOT_COLORS, dotCategoryOf } from './geo/colors';

interface CenterDotsProps {
  markers: readonly CenterMarkerDTO[];
  projection: GeoProjection;
  /** Escala atual do zoom: o raio visual fica proporcional em qualquer nível. */
  scale: number;
  radius?: number;
  onOpenCenter: (id: string) => void;
}

const RADIUS_PX = 4;

/** Pontos dos centros sobre o mapa (contorno branco, clicáveis). */
export function CenterDots({
  markers,
  projection,
  scale,
  radius = RADIUS_PX,
  onOpenCenter,
}: CenterDotsProps) {
  return (
    <g data-testid="center-dots">
      {markers.map((marker) => {
        const point = projection([marker.lng, marker.lat]);
        if (!point) return null; // fora da projeção: o centro ainda conta nos números
        const label = marker.acronym ? `${marker.name} (${marker.acronym})` : marker.name;
        return (
          <circle
            key={marker.id}
            data-center={marker.id}
            role="button"
            tabIndex={0}
            aria-label={`Abrir ${label}`}
            cx={point[0]}
            cy={point[1]}
            r={radius / scale}
            fill={DOT_COLORS[dotCategoryOf(marker)]}
            stroke="#FFFFFF"
            strokeWidth={1.5 / scale}
            className="cursor-pointer outline-none focus-visible:stroke-cyan-500"
            onClick={(event) => {
              event.stopPropagation();
              onOpenCenter(marker.id);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onOpenCenter(marker.id);
              }
            }}
          >
            <title>{label}</title>
          </circle>
        );
      })}
    </g>
  );
}
