'use client';

import type { FacetOptionDTO, FacetsDTO } from '@/domain/schemas/dtos';
import type { DashboardFilters } from '@/domain/schemas/filters';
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

import { ConditionFacet } from './ConditionFacet';
import { FacetGroup, type FacetOption } from './FacetGroup';

type ListFacet = Exclude<keyof DashboardFilters, 'q' | 'verified' | 'conditions'>;

const FACETS: readonly {
  key: ListFacet;
  title: string;
  labels: Record<string, string>;
  searchable?: boolean;
}[] = [
  { key: 'regions', title: 'Região', labels: MACRO_REGION_LABELS },
  { key: 'states', title: 'UF', labels: UF_LABELS, searchable: true },
  { key: 'types', title: 'Organização', labels: CENTER_TYPE_LABELS },
  { key: 'natures', title: 'Gestão', labels: LEGAL_NATURE_LABELS },
  { key: 'statuses', title: 'Situação', labels: SERVICE_STATUS_LABELS },
  { key: 'pillars', title: 'Atividades', labels: PILLAR_LABELS },
  { key: 'modalities', title: 'Técnicas', labels: MODALITY_LABELS },
];

const TRAILING_FACETS: readonly {
  key: ListFacet;
  title: string;
  labels: Record<string, string>;
}[] = [
  { key: 'access', title: 'Formas de acesso', labels: ACCESS_TYPE_LABELS },
  { key: 'ageGroups', title: 'Faixas etárias', labels: AGE_GROUP_LABELS },
  { key: 'professions', title: 'Profissões', labels: PROFESSION_LABELS },
];

const toOptions = (
  options: readonly FacetOptionDTO[],
  labels: Record<string, string>,
): FacetOption[] => options.map((o) => ({ ...o, label: labels[o.value] ?? o.value }));

/**
 * Sidebar de filtros (SPEC §14.3). Ordem: Região, UF, Tipo, Natureza, Pilar, Modalidade,
 * Condição (agrupada), Acesso, Profissão, Verificado. Os counts já vêm calculados do servidor.
 */
export function FilterSidebar({ facets }: { facets: FacetsDTO }) {
  const { toggle, set } = useDashboardFilters();

  const renderFacet = ({
    key,
    title,
    labels,
    searchable,
  }: {
    key: ListFacet;
    title: string;
    labels: Record<string, string>;
    searchable?: boolean;
  }) => (
    <FacetGroup
      key={key}
      title={title}
      options={toOptions(facets[key], labels)}
      // O valor vem de uma opção do enum correspondente (as opções são geradas dele no servidor).
      onToggle={(value) => toggle(key, value as never)}
      searchable={searchable ?? false}
    />
  );

  return (
    <div className="flex flex-col">
      {FACETS.map(renderFacet)}
      <ConditionFacet
        conditions={facets.conditions}
        groups={facets.conditionGroups}
        onChange={(conditions) => set({ conditions })}
      />
      {TRAILING_FACETS.map(renderFacet)}
      <FacetGroup
        title="Rede NAPeN"
        options={[
          {
            value: 'verified',
            label: 'Somente membros da Rede NAPeN',
            count: facets.verified.count,
            selected: facets.verified.selected,
          },
        ]}
        onToggle={() => set({ verified: !facets.verified.selected })}
      />
    </div>
  );
}
