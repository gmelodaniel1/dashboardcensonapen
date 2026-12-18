'use client';

import type { DirectoryTab } from '@/domain/schemas/filters';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { useDirectoryState } from '@/lib/url-state';

const TABS: readonly { value: DirectoryTab; label: string }[] = [
  { value: 'centers', label: 'Centros' },
  { value: 'professionals', label: 'Pesquisadores & Clínicos' },
  { value: 'equipments', label: 'Equipamentos' },
];

export const DIRECTORY_TAB_ID = (tab: DirectoryTab): string => `directory-tab-${tab}`;
export const DIRECTORY_PANEL_ID = 'directory-panel';

interface DirectoryTabsProps {
  active: DirectoryTab;
  /** `|C*|`, `|P*|` e `|E*|` (`meta.scopeCounts`). */
  counts: Record<DirectoryTab, number>;
}

/** Abas do diretório, controladas pela URL. Trocar de aba reinicia a página e a ordenação. */
export function DirectoryTabs({ active, counts }: DirectoryTabsProps) {
  const { setTab } = useDirectoryState();

  return (
    <div
      role="tablist"
      aria-label="Diretório"
      className="flex gap-1 overflow-x-auto border-b border-border"
    >
      {TABS.map((tab) => {
        const selected = active === tab.value;
        return (
          <button
            key={tab.value}
            id={DIRECTORY_TAB_ID(tab.value)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={DIRECTORY_PANEL_ID}
            onClick={() => void setTab(tab.value)}
            className={cn(
              '-mb-px flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors',
              selected
                ? 'border-navy-800 text-navy-950'
                : 'border-transparent text-muted hover:text-navy-950',
            )}
          >
            {tab.label}
            <span className="rounded-full bg-navy-950/8 px-2 py-0.5 text-xs tabular-nums">
              {formatNumber(counts[tab.value])}
            </span>
          </button>
        );
      })}
    </div>
  );
}
