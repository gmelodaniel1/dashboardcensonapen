import type { AccessType, Pillar } from '@/domain/schemas/enums';

// Hex dos tokens editoriais (Design.md). O Recharts pinta SVG e precisa do valor literal.
export const CHART_COLORS = {
  /** Barras em teal institucional. */
  bar: '#1B7F8C',
  /** Barra selecionada: azul-marinho editorial. */
  selected: '#1D2F5F',
  pillar: {
    ASSISTENCIA: '#1B7F8C',
    PESQUISA: '#1D2F5F',
    ENSINO: '#7A2E6D',
    EXTENSAO: '#2D6A4F',
    INOVACAO: '#C85A32',
  } satisfies Record<Pillar, string>,
  /** Paleta categórica editorial para formas de acesso. */
  access: {
    SUS_GRATUITO: '#1D2F5F',
    PESQUISA_VOLUNTARIOS: '#7A2E6D',
    PARTICULAR: '#1B7F8C',
    CONVENIO: '#4A8F99',
    FILANTROPICO_GRATUITO: '#2D6A4F',
  } satisfies Record<AccessType, string>,
} as const;

/** Opacidade das barras NÃO selecionadas quando existe uma seleção. */
export const DIMMED_OPACITY = 0.4;
