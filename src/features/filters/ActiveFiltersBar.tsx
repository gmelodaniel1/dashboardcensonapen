'use client';

import { X } from 'lucide-react';

import type { DashboardFilters } from '@/domain/schemas/filters';
import { getCondition } from '@/domain/taxonomy/conditions';
import {
  ACCESS_TYPE_LABELS,
  AGE_GROUP_LABELS,
  CENTER_TYPE_LABELS,
  LEGAL_NATURE_LABELS,
  MACRO_REGION_LABELS,
  MODALITY_LABELS,
  PILLAR_LABELS,
  PROFESSION_LABELS,
  SERVICE_STATUS_LABELS,
  UF_LABELS,
} from '@/domain/taxonomy/labels';
import { useDashboardFilters } from '@/lib/url-state';

type ListFacet = Exclude<keyof DashboardFilters, 'q' | 'verified'>;

const LABELS: Record<ListFacet, (value: string) => string> = {
  regions: (v) => MACRO_REGION_LABELS[v as keyof typeof MACRO_REGION_LABELS] ?? v,
  states: (v) => UF_LABELS[v as keyof typeof UF_LABELS] ?? v,
  types: (v) => CENTER_TYPE_LABELS[v as keyof typeof CENTER_TYPE_LABELS] ?? v,
  natures: (v) => LEGAL_NATURE_LABELS[v as keyof typeof LEGAL_NATURE_LABELS] ?? v,
  pillars: (v) => PILLAR_LABELS[v as keyof typeof PILLAR_LABELS] ?? v,
  modalities: (v) => MODALITY_LABELS[v as keyof typeof MODALITY_LABELS] ?? v,
  conditions: (v) => getCondition(v)?.label ?? v,
  access: (v) => ACCESS_TYPE_LABELS[v as keyof typeof ACCESS_TYPE_LABELS] ?? v,
  professions: (v) => PROFESSION_LABELS[v as keyof typeof PROFESSION_LABELS] ?? v,
  ageGroups: (v) => AGE_GROUP_LABELS[v as keyof typeof AGE_GROUP_LABELS] ?? v,
  statuses: (v) => SERVICE_STATUS_LABELS[v as keyof typeof SERVICE_STATUS_LABELS] ?? v,
};

const ORDER: readonly ListFacet[] = [
  'regions',
  'states',
  'types',
  'natures',
  'statuses',
  'pillars',
  'modalities',
  'conditions',
  'access',
  'ageGroups',
  'professions',
];

interface Chip {
  id: string;
  label: string;
  remove: () => void;
}

/** Um chip por valor selecionado (com ×) e o botão "Limpar filtros (n)". Some sem filtros. */
export function ActiveFiltersBar() {
  const { filters, activeCount, toggle, setQ, set, clear } = useDashboardFilters();
  if (activeCount === 0) return null;

  const chips: Chip[] = [];
  if (filters.q !== undefined) {
    chips.push({ id: 'q', label: `Busca: ${filters.q}`, remove: () => setQ('') });
  }
  for (const facet of ORDER) {
    for (const value of filters[facet] ?? []) {
      chips.push({
        id: `${facet}:${value}`,
        label: LABELS[facet](value),
        remove: () => toggle(facet, value as never),
      });
    }
  }
  if (filters.verified === true) {
    chips.push({
      id: 'verified',
      label: 'Membro verificado',
      remove: () => set({ verified: false }),
    });
  }

  return (
    <section aria-label="Filtros ativos" className="flex flex-wrap items-center gap-2">
      <ul className="flex flex-wrap items-center gap-2">
        {chips.map((chip) => (
          <li
            key={chip.id}
            className="inline-flex items-center gap-1 rounded-full border border-teal/30 bg-teal/10 py-1 pr-1 pl-3 text-xs font-medium text-teal-dark"
          >
            <span>{chip.label}</span>
            <button
              type="button"
              aria-label={`Remover filtro: ${chip.label}`}
              onClick={chip.remove}
              className="rounded-full p-0.5 hover:bg-teal/20"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={clear}
        className="text-xs font-medium text-ink-muted underline underline-offset-2 hover:text-ink"
      >
        {`Limpar filtros (${activeCount})`}
      </button>
    </section>
  );
}
