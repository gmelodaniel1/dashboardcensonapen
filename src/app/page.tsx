import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { parseDashboardView, parseDirectoryQuery, parseFilters } from '@/domain/filters/parse';
import {
  ChartsSection,
  DirectorySection,
  DrawerSection,
  EditorialRailSection,
  FilterBarSection,
  FreshnessSection,
  KpiSection,
  MapSection,
  RegionSection,
  StaleSection,
} from '@/features/dashboard/DashboardSections';
import { CardSkeleton, EditorialRailSkeleton, FilterBarSkeleton, MapCanvasSkeleton } from '@/features/dashboard/skeletons';
import { ActiveFiltersBar } from '@/features/filters/ActiveFiltersBar';
import { AboutCensusSection } from '@/features/editorial/AboutCensusSection';
import { MethodologySection } from '@/features/editorial/MethodologySection';
import { KpiRowSkeleton } from '@/features/kpis/KpiRowSkeleton';
import { AppHeader } from '@/features/layout/AppHeader';
import { DashboardShell } from '@/features/layout/DashboardShell';
import { EditorialFooter } from '@/features/layout/EditorialFooter';
import { EditorialHero } from '@/features/layout/EditorialHero';
import { HeaderNav } from '@/features/layout/HeaderNav';
import { withCorrectedPage } from '@/lib/page-url';
import { getServices } from '@/server/container';

// Os dados mudam a cada filtro: a página é sempre renderizada no servidor (SPEC §12.1).
export const dynamic = 'force-dynamic';

type SearchParams = Record<string, string | string[] | undefined>;

export default async function HomePage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const activeView = parseDashboardView(searchParams);
  const filters = parseFilters(searchParams);
  const directory = parseDirectoryQuery(searchParams);
  const rawCenter = searchParams.center;
  const centerId = typeof rawCenter === 'string' && rawCenter !== '' ? rawCenter : undefined;

  const needsData = activeView === 'mapa' || activeView === 'estatisticas';
  const { dashboard, directory: directoryService, center } = getServices();

  // As consultas começam JÁ, em paralelo, apenas quando a aba ativa precisa de dados.
  const view = needsData ? dashboard.getDashboard(filters) : undefined;
  const detail =
    needsData && centerId !== undefined ? center.getCenterDetail(centerId) : Promise.resolve(null);

  let resolvedDirectory:
    | Awaited<ReturnType<typeof directoryService.listCenters>>
    | undefined;
  if (activeView === 'estatisticas') {
    resolvedDirectory = await directoryService.listCenters(filters, directory);
    if (resolvedDirectory.page !== directory.page) {
      redirect(`/?${withCorrectedPage(searchParams, resolvedDirectory.page)}`);
    }
  }

  return (
    <DashboardShell header={<AppHeader nav={<HeaderNav />} />}>
      {view && (
        <Suspense fallback={null}>
          <StaleSection view={view} />
          <FreshnessSection view={view} />
        </Suspense>
      )}

      {activeView === 'mapa' && view && (
        <>
          <EditorialHero />
          <Suspense fallback={<FilterBarSkeleton />}>
            <FilterBarSection view={view} />
          </Suspense>
          <ActiveFiltersBar />
          <div className="grid items-start gap-8 pt-2 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Suspense fallback={<MapCanvasSkeleton />}>
                <MapSection view={view} variant="editorial" />
              </Suspense>
            </div>
            <aside
              aria-label="Resumo e últimos cadastros"
              className="lg:col-span-5 lg:border-l lg:border-border lg:pl-8"
            >
              <Suspense fallback={<EditorialRailSkeleton />}>
                <EditorialRailSection view={view} />
              </Suspense>
            </aside>
          </div>
          <Suspense fallback={null}>
            <DrawerSection detail={detail} />
          </Suspense>
        </>
      )}

      {activeView === 'estatisticas' && view && resolvedDirectory && (
        <>
          <section
            aria-labelledby="stats-title"
            className="border-b border-border pt-2 pb-4"
          >
            <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-ink-muted uppercase">
              III Censo • Rede NAPeN
            </p>
            <h1
              id="stats-title"
              className="mt-2 font-serif text-3xl leading-tight font-bold tracking-tight text-ink sm:text-4xl"
            >
              Estatísticas da neuromodulação no Brasil
            </h1>
            <p className="mt-1.5 text-xs text-ink-muted">
              Clique em qualquer barra dos gráficos para filtrar o painel.
            </p>
          </section>
          <Suspense fallback={<FilterBarSkeleton />}>
            <FilterBarSection view={view} />
          </Suspense>
          <ActiveFiltersBar />
          <Suspense fallback={<KpiRowSkeleton />}>
            <KpiSection view={view} />
          </Suspense>
          <Suspense fallback={<CardSkeleton />}>
            <RegionSection view={view} />
          </Suspense>
          <Suspense fallback={<CardSkeleton />}>
            <ChartsSection view={view} />
          </Suspense>
          <Suspense fallback={<CardSkeleton className="h-96" />}>
            <DirectorySection
              view={view}
              content={{ tab: 'centers', data: resolvedDirectory }}
              servicesOnly
            />
          </Suspense>
          <Suspense fallback={null}>
            <DrawerSection detail={detail} />
          </Suspense>
        </>
      )}

      {activeView === 'sobre' && <AboutCensusSection />}

      {activeView === 'metodologia' && <MethodologySection />}

      <EditorialFooter />
    </DashboardShell>
  );
}
