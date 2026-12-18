'use client';

import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { FacetOptionDTO, FacetsDTO } from '@/domain/schemas/dtos';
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
import { normalizeText } from '@/domain/text';
import { cn } from '@/lib/cn';
import { useDashboardFilters } from '@/lib/url-state';

import { ConditionFacet } from './ConditionFacet';
import { FacetGroup, optionAriaLabel, type FacetOption } from './FacetGroup';
import { FilterPillPopover } from './FilterPillPopover';
import { HeaderSearch } from './HeaderSearch';

type MenuKey = 'location' | 'modalities' | 'natures' | 'access';

const toOptions = (
  options: readonly FacetOptionDTO[],
  labels: Record<string, string>,
): FacetOption[] => options.map((o) => ({ ...o, label: labels[o.value] ?? o.value }));

function summarizeSelection(
  prefix: string,
  placeholder: string,
  selectedLabels: readonly string[],
): string {
  if (selectedLabels.length === 0) return placeholder;
  if (selectedLabels.length <= 2) return `${prefix}: ${selectedLabels.join(', ')}`;
  return `${prefix} (${selectedLabels.length})`;
}

interface CheckboxListProps {
  options: readonly FacetOption[];
  onToggle: (value: string) => void;
  className?: string;
}

function CheckboxList({ options, onToggle, className }: CheckboxListProps) {
  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      {options.map((option) => {
        const disabled = option.count === 0 && !option.selected;
        return (
          <label
            key={option.value}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-paper-alt/70',
              disabled && 'cursor-not-allowed opacity-50',
            )}
          >
            <Checkbox
              id={`opt-${option.value}`}
              name={`opt-${option.value}`}
              checked={option.selected}
              disabled={disabled}
              aria-label={optionAriaLabel(option.label, option.count)}
              onChange={() => onToggle(option.value)}
            />
            <span className="min-w-0 flex-1 truncate text-ink">{option.label}</span>
            <span aria-hidden="true" className="font-mono text-[11px] text-ink-muted tabular-nums">
              {option.count}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/** Barra horizontal de filtros em pílulas + busca inline + drawer "Mais filtros" (T4). */
export function FilterBar({ facets }: { facets: FacetsDTO }) {
  const { filters, activeCount, toggle, set, clear } = useDashboardFilters();
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [ufQuery, setUfQuery] = useState('');

  const handleMenuChange = (key: MenuKey) => (nextOpen: boolean) => {
    setOpenMenu(nextOpen ? key : null);
  };

  // Localização (Região + UF)
  const selectedRegions = facets.regions.filter((r) => r.selected);
  const selectedStates = facets.states.filter((s) => s.selected);
  const locationParts = [
    ...selectedStates.map((s) => s.value),
    ...selectedRegions.map((r) => MACRO_REGION_LABELS[r.value as keyof typeof MACRO_REGION_LABELS] ?? r.value),
  ];
  const locationLabel =
    locationParts.length === 0
      ? 'Todos os Estados'
      : locationParts.length <= 2
        ? locationParts.join(', ')
        : `${locationParts.length} localidades`;

  const normalizedUfQuery = normalizeText(ufQuery);
  const stateOptions = toOptions(facets.states, UF_LABELS).filter(
    (o) =>
      normalizedUfQuery === '' ||
      normalizeText(o.label).includes(normalizedUfQuery) ||
      normalizeText(o.value).includes(normalizedUfQuery),
  );

  // Técnicas
  const modalityOptions = toOptions(facets.modalities, MODALITY_LABELS);
  const selectedModalities = modalityOptions.filter((o) => o.selected);
  const modalitiesLabel = summarizeSelection(
    'Técnicas',
    'Técnicas',
    selectedModalities.map((o) => o.label),
  );

  // Natureza + Rede NAPeN
  const natureOptions = toOptions(facets.natures, LEGAL_NATURE_LABELS);
  const selectedNatures = natureOptions.filter((o) => o.selected);
  const natureSelectedLabels = [
    ...selectedNatures.map((o) => o.label),
    ...(facets.verified.selected ? ['Rede NAPeN'] : []),
  ];
  const naturesLabel = summarizeSelection('Natureza', 'Natureza', natureSelectedLabels);

  // Formas de acesso / Atendimento
  const accessOptions = toOptions(facets.access, ACCESS_TYPE_LABELS);
  const selectedAccess = accessOptions.filter((o) => o.selected);
  const accessLabel = summarizeSelection(
    'Atendimento',
    'Atendimento',
    selectedAccess.map((o) => o.label),
  );

  // Filtros secundários no drawer "Mais filtros"
  const secondaryCount =
    (filters.types?.length ?? 0) +
    (filters.statuses?.length ?? 0) +
    (filters.pillars?.length ?? 0) +
    (filters.conditions?.length ?? 0) +
    (filters.ageGroups?.length ?? 0) +
    (filters.professions?.length ?? 0);

  return (
    <section aria-label="Filtros do mapa" className="border-b border-border py-2.5 sm:py-3">
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <span className="mr-0.5 text-xs font-semibold text-ink sm:mr-1">Filtrar por:</span>

        <FilterPillPopover
          id="filter-location"
          label={locationLabel}
          panelLabel="Filtrar por estado ou região"
          emphasis={locationParts.length > 0 ? 'solid' : 'outline'}
          open={openMenu === 'location'}
          onOpenChange={handleMenuChange('location')}
          panelClassName="w-80"
        >
          <div className="flex flex-col gap-2">
            {locationParts.length > 0 && (
              <button
                type="button"
                onClick={() => set({ states: [], regions: [] })}
                className="self-start text-xs font-semibold text-teal hover:underline"
              >
                Todos os Estados
              </button>
            )}
            <div>
              <p className="mb-1 font-mono text-[10px] font-medium tracking-wider text-ink-muted uppercase">
                Região
              </p>
              <CheckboxList
                options={toOptions(facets.regions, MACRO_REGION_LABELS)}
                onToggle={(value) => toggle('regions', value as never)}
              />
            </div>
            <div className="border-t border-border pt-2">
              <p className="mb-1.5 font-mono text-[10px] font-medium tracking-wider text-ink-muted uppercase">
                Estado (UF)
              </p>
              <Input
                id="filter-uf-search"
                name="ufSearch"
                type="search"
                aria-label="Buscar estado"
                placeholder="Buscar estado…"
                value={ufQuery}
                onChange={(event) => setUfQuery(event.target.value)}
                className="mb-2 h-8 text-xs"
              />
              <CheckboxList
                options={stateOptions}
                onToggle={(value) => toggle('states', value as never)}
                className="max-h-52 overflow-y-auto"
              />
              {stateOptions.length === 0 && (
                <p className="px-1 py-1 text-xs text-ink-muted">Nenhum estado encontrado.</p>
              )}
            </div>
          </div>
        </FilterPillPopover>

        <FilterPillPopover
          id="filter-modalities"
          label={modalitiesLabel}
          panelLabel="Filtrar por técnicas"
          emphasis={selectedModalities.length > 0 ? 'tinted' : 'outline'}
          open={openMenu === 'modalities'}
          onOpenChange={handleMenuChange('modalities')}
        >
          <CheckboxList
            options={modalityOptions}
            onToggle={(value) => toggle('modalities', value as never)}
            className="max-h-64 overflow-y-auto"
          />
        </FilterPillPopover>

        <FilterPillPopover
          id="filter-natures"
          label={naturesLabel}
          panelLabel="Filtrar por natureza e vínculo"
          emphasis={natureSelectedLabels.length > 0 ? 'tinted' : 'outline'}
          open={openMenu === 'natures'}
          onOpenChange={handleMenuChange('natures')}
        >
          <CheckboxList
            options={natureOptions}
            onToggle={(value) => toggle('natures', value as never)}
          />
          <div className="mt-2 border-t border-border pt-2">
            <label className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-paper-alt/70">
              <Checkbox
                id="filter-verified-napen"
                name="verified"
                checked={facets.verified.selected}
                aria-label={optionAriaLabel('Somente membros da Rede NAPeN', facets.verified.count)}
                onChange={() => set({ verified: !facets.verified.selected })}
              />
              <span className="min-w-0 flex-1 truncate text-ink">
                Somente membros da Rede NAPeN
              </span>
              <span aria-hidden="true" className="font-mono text-[11px] text-ink-muted tabular-nums">
                {facets.verified.count}
              </span>
            </label>
          </div>
        </FilterPillPopover>

        <FilterPillPopover
          id="filter-access"
          label={accessLabel}
          panelLabel="Filtrar por forma de atendimento"
          emphasis={selectedAccess.length > 0 ? 'tinted' : 'outline'}
          open={openMenu === 'access'}
          onOpenChange={handleMenuChange('access')}
        >
          <CheckboxList
            options={accessOptions}
            onToggle={(value) => toggle('access', value as never)}
          />
        </FilterPillPopover>

        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setMoreOpen(true);
          }}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs whitespace-nowrap transition-colors',
            secondaryCount > 0
              ? 'border-teal/60 bg-teal/10 font-semibold text-teal-dark hover:bg-teal/15'
              : 'border-border bg-white font-medium text-ink hover:border-teal/50 hover:bg-paper-alt/60',
          )}
        >
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          <span>Mais filtros</span>
          {secondaryCount > 0 && (
            <span className="rounded-full bg-teal px-1.5 py-0.5 font-mono text-[10px] leading-none text-white">
              {secondaryCount}
            </span>
          )}
        </button>

        <div className="flex w-full items-center gap-2 lg:ml-auto lg:w-auto">
          <span className="hidden h-5 w-px bg-border lg:inline-block" aria-hidden="true" />
          <HeaderSearch variant="inline" placeholder="Buscar cidade ou instituição…" />
        </div>
      </div>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Mais filtros</SheetTitle>
            <SheetDescription>
              Refine por organização, situação, atividades, condições clínicas, faixas etárias e
              profissões.
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col">
            <FacetGroup
              title="Organização"
              options={toOptions(facets.types, CENTER_TYPE_LABELS)}
              onToggle={(value) => toggle('types', value as never)}
            />
            <FacetGroup
              title="Situação"
              options={toOptions(facets.statuses, SERVICE_STATUS_LABELS)}
              onToggle={(value) => toggle('statuses', value as never)}
            />
            <FacetGroup
              title="Atividades"
              options={toOptions(facets.pillars, PILLAR_LABELS)}
              onToggle={(value) => toggle('pillars', value as never)}
            />
            <ConditionFacet
              conditions={facets.conditions}
              groups={facets.conditionGroups}
              onChange={(conditions) => set({ conditions })}
            />
            <FacetGroup
              title="Faixas etárias"
              options={toOptions(facets.ageGroups, AGE_GROUP_LABELS)}
              onToggle={(value) => toggle('ageGroups', value as never)}
            />
            <FacetGroup
              title="Profissões"
              options={toOptions(facets.professions, PROFESSION_LABELS)}
              onToggle={(value) => toggle('professions', value as never)}
            />
          </div>
          {activeCount > 0 && (
            <div className="mt-auto border-t border-border pt-3">
              <button
                type="button"
                onClick={() => {
                  clear();
                  setMoreOpen(false);
                }}
                className="text-xs font-semibold text-teal underline underline-offset-2 hover:text-teal-dark"
              >
                {`Limpar filtros (${activeCount})`}
              </button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}
