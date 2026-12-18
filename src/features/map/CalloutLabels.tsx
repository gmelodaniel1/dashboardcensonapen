'use client';

import type { UF } from '@/domain/schemas/enums';

import type { Band } from './geo/breaks';
import { CHOROPLETH_COLORS } from './geo/colors';

export interface CalloutItem {
  uf: UF;
  /** Centróide da UF na projeção (ponto de partida da linha-guia). */
  centroid: readonly [number, number];
  value: number;
  band: Band | undefined;
}

interface CalloutLabelsProps {
  items: readonly CalloutItem[];
  /** Coluna das caixas (coordenada x do SVG). */
  x: number;
  top: number;
  onActivate: (uf: UF) => void;
  onHover: (uf: UF | null) => void;
}

const BOX_WIDTH = 150;
const BOX_HEIGHT = 26;
const GAP = 6;

/**
 * Caixas laterais para as UFs pequenas (RN, PB, PE, AL, SE, ES, RJ, DF), com linha-guia até o
 * centróide, empilhadas do norte para o sul. Só aparecem as UFs presentes na malha.
 */
export function CalloutLabels({ items, x, top, onActivate, onHover }: CalloutLabelsProps) {
  const ordered = [...items].sort((a, b) => a.centroid[1] - b.centroid[1]);

  return (
    <g data-testid="callouts">
      {ordered.map((item, i) => {
        const y = top + i * (BOX_HEIGHT + GAP);
        return (
          <g
            key={item.uf}
            data-callout={item.uf}
            onMouseEnter={() => onHover(item.uf)}
            onMouseLeave={() => onHover(null)}
            onClick={() => onActivate(item.uf)}
            className="cursor-pointer"
          >
            <line
              x1={item.centroid[0]}
              y1={item.centroid[1]}
              x2={x}
              y2={y + BOX_HEIGHT / 2}
              stroke="#64748B"
              strokeWidth={0.75}
            />
            <rect
              x={x}
              y={y}
              width={BOX_WIDTH}
              height={BOX_HEIGHT}
              rx={5}
              fill="#FFFFFF"
              stroke="#CBD5E1"
            />
            <rect
              x={x + 8}
              y={y + 8}
              width={10}
              height={10}
              rx={2}
              fill={CHOROPLETH_COLORS[item.band?.colorIndex ?? 0]}
              stroke="#94A3B8"
              strokeWidth={0.5}
            />
            <text x={x + 26} y={y + 17} fontSize={12} fill="#0A1A33">
              <tspan fontWeight={600}>{item.uf}</tspan> {item.value}
            </text>
          </g>
        );
      })}
    </g>
  );
}
