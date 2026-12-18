'use client';

import { useDashboardFilters } from '@/lib/url-state';

import { SearchBar } from './SearchBar';

interface HeaderSearchProps {
  placeholder?: string;
  variant?: 'default' | 'inline';
  className?: string;
}

/** Busca ligada à URL (`q`). */
export function HeaderSearch({ placeholder, variant, className }: HeaderSearchProps = {}) {
  const { filters, setQ } = useDashboardFilters();
  return (
    <SearchBar
      value={filters.q ?? ''}
      onSearch={setQ}
      {...(placeholder !== undefined ? { placeholder } : {})}
      {...(variant !== undefined ? { variant } : {})}
      {...(className !== undefined ? { className } : {})}
    />
  );
}
