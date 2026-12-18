import type { ReactNode } from 'react';

import { DataFreshnessWatcher } from '@/features/freshness/DataFreshnessWatcher';
import type { CenterDetailDTO, DashboardViewDTO } from '@/domain/schemas/dtos';

import { AccessChart } from '@/features/charts/AccessChart';
import { AgeGroupChart } from '@/features/charts/AgeGroupChart';
import { ConditionChart } from '@/features/charts/ConditionChart';
import { ModalityRanking } from '@/features/charts/ModalityRanking';
import { PillarChart } from '@/features/charts/PillarChart';
import { ProfessionChart } from '@/features/charts/ProfessionChart';
import { RegionChart } from '@/features/charts/RegionChart';
import { CenterDrawer } from '@/features/center-drawer/CenterDrawer';
import { FilterBar } from '@/features/filters/FilterBar';
import { FilterSidebar } from '@/features/filters/FilterSidebar';
import { DirectoryPanel, type DirectoryContent } from '@/features/directory/DirectoryPanel';
import { EditorialSummaryRail } from '@/features/kpis/EditorialSummaryRail';
import { KpiRow } from '@/features/kpis/KpiRow';
import { StaleDataBanner } from '@/features/layout/StaleDataBanner';
import { NapenMap } from '@/features/map/NapenMap';

// Seções da página como Server Components assíncronos (SPEC §12.1). Cada uma recebe a PROMESSA do
// dado e a aguarda dentro do seu próprio <Suspense>, então a casca aparece na hora e cada bloco
// entra quando o dado chega. Só formatam e exibem DTOs; nada é calculado aqui.

type View = Promise<DashboardViewDTO>;

export async function SidebarSection({ view }: { view: View }) {
  return <FilterSidebar facets={(await view).facets} />;
}

export async function FilterBarSection({ view }: { view: View }) {
  return <FilterBar facets={(await view).facets} />;
}

/** Vigia a versão dos dados (D27): quando a planilha muda, a página se atualiza sozinha. */
export async function FreshnessSection({ view }: { view: View }) {
  return <DataFreshnessWatcher version={(await view).meta.datasetVersion} />;
}

/** Faixa de "dados desatualizados" (D26). Nada é renderizado quando os dados estão frescos. */
export async function StaleSection({ view }: { view: View }) {
  const { meta } = await view;
  return meta.dataStale ? <StaleDataBanner updatedAt={meta.dataUpdatedAt} /> : null;
}

export async function KpiSection({ view }: { view: View }) {
  return <KpiRow kpis={(await view).kpis} />;
}

export async function EditorialRailSection({ view }: { view: View }) {
  const data = await view;
  return <EditorialSummaryRail kpis={data.kpis} recentCenters={data.recentCenters ?? []} />;
}

export async function MapSection({
  view,
  variant = 'card',
}: {
  view: View;
  variant?: 'card' | 'editorial';
}) {
  const { map, meta } = await view;
  return (
    <NapenMap
      map={map}
      selectedStates={meta.appliedFilters.states ?? []}
      variant={variant}
    />
  );
}

export async function RegionSection({ view }: { view: View }) {
  const { charts } = await view;
  return <RegionChart byRegion={charts.byRegion} byState={charts.byState} />;
}

export async function ChartsSection({ view }: { view: View }) {
  const { charts } = await view;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <ModalityRanking data={charts.modalityRanking} />
      <ConditionChart data={charts.byCondition ?? []} />
      <PillarChart data={charts.byPillar} />
      <AccessChart data={charts.byAccess} />
      <ProfessionChart data={charts.byProfession ?? []} />
      <AgeGroupChart data={charts.byAgeGroup ?? []} />
    </div>
  );
}

/** O drawer abre pela URL (`center`); `null` = id inexistente ("Centro não encontrado"). */
export async function DrawerSection({ detail }: { detail: Promise<CenterDetailDTO | null> }) {
  return <CenterDrawer detail={await detail} />;
}

/** O diretório precisa dos contadores das abas (`meta.scopeCounts`), que vêm do dashboard. */
export async function DirectorySection({
  view,
  content,
  servicesOnly,
  actions,
}: {
  view: View;
  content: DirectoryContent;
  servicesOnly?: boolean;
  actions?: ReactNode;
}) {
  const { meta } = await view;
  return (
    <DirectoryPanel
      {...content}
      counts={meta.scopeCounts}
      {...(servicesOnly !== undefined ? { servicesOnly } : {})}
      {...(actions !== undefined ? { actions } : {})}
    />
  );
}
