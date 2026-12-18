'use client';

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

import type { DirectoryTab } from '@/domain/schemas/filters';
import { cn } from '@/lib/cn';

import { nextSort, type SortState } from './sort';

interface SortHeaderProps {
  tab: DirectoryTab;
  label: string;
  /** Chave de ordenação da coluna (SPEC §11.3). Sem ela, ou fora da whitelist, a coluna não é clicável. */
  sortKey?: string;
  sort: SortState;
  /** Recebe a nova ordenação no formato `campo:direção`. */
  onSort: (sort: string) => void;
  className?: string;
}

/** Cabeçalho de coluna (`<th>`). Clicável só nas colunas ordenáveis; alterna asc/desc. */
export function SortHeader({ tab, label, sortKey, sort, onSort, className }: SortHeaderProps) {
  const next = sortKey === undefined ? undefined : nextSort(tab, sortKey, sort);
  const baseClass = cn(
    'px-3 py-2 text-left text-xs font-semibold tracking-wide text-muted uppercase whitespace-nowrap',
    className,
  );

  if (sortKey === undefined || next === undefined) {
    return (
      <th scope="col" className={baseClass}>
        {label}
      </th>
    );
  }

  const active = sort.key === sortKey;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;

  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={baseClass}
    >
      <button
        type="button"
        onClick={() => onSort(next)}
        className={cn(
          'inline-flex items-center gap-1 uppercase hover:text-navy-950',
          active && 'text-navy-950',
        )}
      >
        {label}
        <Icon className="size-3.5" aria-hidden="true" />
      </button>
    </th>
  );
}
