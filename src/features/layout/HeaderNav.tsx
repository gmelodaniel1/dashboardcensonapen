'use client';

import type { DashboardView } from '@/domain/schemas/filters';
import { cn } from '@/lib/cn';
import { useDashboardView } from '@/lib/url-state';

const NAV_ITEMS: readonly { id: DashboardView; label: string }[] = [
  { id: 'mapa', label: 'O Mapa' },
  { id: 'estatisticas', label: 'Estatísticas' },
  { id: 'sobre', label: 'Sobre o Censo' },
  { id: 'metodologia', label: 'Metodologia' },
];

export function HeaderNav() {
  const { view, setView } = useDashboardView();

  return (
    <nav
      aria-label="Navegação principal"
      className="flex items-center gap-4 overflow-x-auto [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = view === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => void setView(item.id)}
            className={cn(
              'relative border-b-2 py-2 text-[13px] whitespace-nowrap transition-colors sm:text-sm',
              isActive
                ? 'border-teal font-semibold text-ink'
                : 'border-transparent font-medium text-ink-muted hover:text-ink',
            )}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
