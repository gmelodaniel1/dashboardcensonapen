'use client';

import type { ReactNode } from 'react';

import { UrlTransitionProvider, useUrlTransition } from '@/lib/url-transition';

import { MobileFiltersButton } from './MobileFiltersButton';
import { UpdatingIndicator } from './UpdatingIndicator';

interface DashboardShellProps {
  header: ReactNode;
  /** Sidebar de filtros: fixa em `lg`, dentro de um painel abaixo disso. Quando omitida, libera 100% da largura. */
  sidebar?: ReactNode;
  activeFilterCount?: number;
  children: ReactNode;
}

/** Barra fina no topo enquanto o servidor recalcula; o conteúdo anterior continua visível. */
function ProgressBar() {
  const { isPending } = useUrlTransition();
  if (!isPending) return null;
  return (
    <div
      role="progressbar"
      aria-label="Atualizando dados"
      className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-cyan-500/20"
    >
      <div className="h-full w-1/3 animate-pulse bg-cyan-500" />
    </div>
  );
}

/** `<main>` com `aria-busy` ligado à transição compartilhada. */
function MainContent({
  children,
  centered = false,
}: {
  children: ReactNode;
  centered?: boolean;
}) {
  const { isPending } = useUrlTransition();
  return (
    <main
      id="conteudo"
      tabIndex={-1}
      aria-busy={isPending}
      className={
        centered
          ? 'mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-5 outline-none lg:px-6'
          : 'flex flex-col gap-4 p-4 outline-none lg:px-6'
      }
    >
      {!centered ? (
        <div className="hidden min-h-7 lg:block">
          <UpdatingIndicator />
        </div>
      ) : (
        <div className="fixed right-4 bottom-4 z-40">
          <UpdatingIndicator />
        </div>
      )}
      {children}
    </main>
  );
}

/**
 * Esqueleto da página (SPEC §14.2). Também provê a transição compartilhada: qualquer mudança
 * de filtro/aba/página nos componentes filhos liga o mesmo indicador "Atualizando…".
 */
export function DashboardShell({
  header,
  sidebar,
  activeFilterCount = 0,
  children,
}: DashboardShellProps) {
  return (
    <UrlTransitionProvider>
      <ProgressBar />
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-lg"
      >
        Pular para o conteúdo
      </a>
      {header}
      {sidebar !== undefined ? (
        <div className="lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
          <aside
            aria-label="Filtros"
            className="hidden border-r border-border bg-card lg:sticky lg:top-[var(--header-height,4.5rem)] lg:block lg:h-[calc(100dvh-var(--header-height,4.5rem))] lg:overflow-y-auto lg:p-4"
          >
            {sidebar}
          </aside>
          <div className="min-w-0">
            <div className="flex items-center gap-3 px-4 pt-3 lg:hidden">
              <MobileFiltersButton activeCount={activeFilterCount}>{sidebar}</MobileFiltersButton>
              <UpdatingIndicator />
            </div>
            <MainContent>{children}</MainContent>
          </div>
        </div>
      ) : (
        <div className="min-w-0">
          <div className="px-4 pt-3 lg:hidden">
            <UpdatingIndicator />
          </div>
          <MainContent centered>{children}</MainContent>
        </div>
      )}
    </UrlTransitionProvider>
  );
}
