import type { CenterType, LegalNature } from '@/domain/schemas/enums';

import type { Band } from './breaks';

/** Faixas do coroplético editorial sage-teal: índice 0 = sem registro; 1..5 = sage claro → teal profundo. */
export const CHOROPLETH_COLORS: Record<Band['index'], string> = {
  0: '#E7ECEB',
  1: '#D4E4E2',
  2: '#B2D2D0',
  3: '#7EB5B6',
  4: '#3E8B93',
  5: '#1A5E68',
};

/**
 * Rampa sage-mint mais leve para o modo editorial (`O Mapa`), garantindo alto contraste
 * das bolinhas coloridas (azul-marinho, teal e roxo) sobre estados de alta densidade.
 */
export const EDITORIAL_CHOROPLETH_COLORS: Record<Band['index'], string> = {
  0: '#EAEFED',
  1: '#DCE7E5',
  2: '#C8DDDA',
  3: '#B1D0CD',
  4: '#96BFC0',
  5: '#7AAEB0',
};

/** Texto legível sobre cada faixa (contraste AA): claro nas faixas escuras. */
export function textColorOn(index: Band['index']): string {
  return index >= 4 ? '#FFFFFF' : '#141C24';
}

export const MAP_COLORS = {
  stroke: '#FFFFFF',
  strokeActive: '#141C24',
  /** Opacidade de UF/município fora do foco (SPEC §14.1). */
  dimmedOpacity: 0.25,
} as const;

export const EDITORIAL_MAP_COLORS = {
  /** Contorno cartográfico sutil para que todos os estados (inclusive claros/litorâneos) tenham silhueta nítida sobre #F7F8F7. */
  stroke: '#94A9AC',
  strokeMunicipality: '#B6C7C9',
  strokeActive: '#141C24',
} as const;

export const DOT_COLORS = {
  public: '#1D2F5F',
  private: '#1B7F8C',
  academic: '#7A2E6D',
} as const;

export type MapDotCategory = 'public' | 'private' | 'academic';

export function dotCategoryOf(marker: {
  type: CenterType;
  legalNature?: LegalNature;
}): MapDotCategory {
  if (marker.type === 'PUBLIC_ACADEMIC') return 'academic';
  if (marker.legalNature === 'PUBLICO' || marker.legalNature === 'FILANTROPICO') {
    return 'public';
  }
  return 'private';
}
