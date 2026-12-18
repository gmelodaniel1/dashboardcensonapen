'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { normalizeText } from '@/domain/text';
import { cn } from '@/lib/cn';
import { pluralize } from '@/lib/format';

export interface FacetOption {
  value: string;
  label: string;
  count: number;
  selected: boolean;
}

const COLLAPSED_LIMIT = 8;

interface FacetGroupProps {
  title: string;
  options: readonly FacetOption[];
  onToggle: (value: string) => void;
  /** Campo de busca interno (usado na faceta de UF, que tem 27 opções). */
  searchable?: boolean;
}

/** Texto lido pelo leitor de tela: "Pernambuco, 12 centros" (o count visual é só decorativo). */
export const optionAriaLabel = (label: string, count: number): string =>
  `${label}, ${pluralize(count, 'centro')}`;

export function FacetGroup({ title, options, onToggle, searchable = false }: FacetGroupProps) {
  const [open, setOpen] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState('');

  const query = normalizeText(filter);
  const matching =
    query === '' ? options : options.filter((o) => normalizeText(o.label).includes(query));
  // Itens selecionados nunca ficam escondidos atrás do "Ver mais".
  const showAll = expanded || query !== '' || matching.length <= COLLAPSED_LIMIT;
  const visible = showAll ? matching : matching.filter((o, i) => i < COLLAPSED_LIMIT || o.selected);
  const hasMore = query === '' && matching.length > COLLAPSED_LIMIT;

  return (
    <fieldset className="border-b border-border py-3 last:border-b-0">
      <legend className="sr-only">{title}</legend>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-sm font-semibold text-navy-950"
      >
        {title}
        <ChevronDown
          className={cn('size-4 text-muted transition-transform', !open && '-rotate-90')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="mt-2 flex flex-col gap-1">
          {searchable && (
            <Input
              id={`facet-search-${title.toLowerCase().replace(/\s+/g, '-')}`}
              name={`facet-search-${title.toLowerCase().replace(/\s+/g, '-')}`}
              type="search"
              aria-label={`Buscar em ${title}`}
              placeholder={`Buscar ${title.toLowerCase()}…`}
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="mb-1 h-8 text-xs"
            />
          )}
          {visible.map((option) => (
            <label
              key={option.value}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-surface',
                option.count === 0 && !option.selected && 'cursor-not-allowed text-muted',
              )}
            >
              <Checkbox
                id={`facet-${option.value}`}
                name={`facet-${option.value}`}
                checked={option.selected}
                disabled={option.count === 0 && !option.selected}
                aria-label={optionAriaLabel(option.label, option.count)}
                onChange={() => onToggle(option.value)}
              />
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              <span aria-hidden="true" className="text-xs text-muted tabular-nums">
                {option.count}
              </span>
            </label>
          ))}
          {query !== '' && matching.length === 0 && (
            <p className="px-1 text-xs text-muted">Nenhuma opção encontrada.</p>
          )}
          {hasMore && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="self-start px-1 text-xs font-medium text-navy-800 underline-offset-2 hover:underline"
            >
              {expanded ? 'Ver menos' : `Ver mais (${matching.length - COLLAPSED_LIMIT})`}
            </button>
          )}
        </div>
      )}
    </fieldset>
  );
}
