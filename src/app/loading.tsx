import { CardSkeleton, SidebarSkeleton } from '@/features/dashboard/skeletons';
import { KpiRowSkeleton } from '@/features/kpis/KpiRowSkeleton';
import { Skeleton } from '@/components/ui/skeleton';

/** Carregamento inicial: esqueleto do layout inteiro (SPEC §14.4). */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Carregando o dashboard">
      <div className="h-[var(--header-height)] bg-navy-950 px-4 py-3">
        <Skeleton className="h-6 w-40 bg-white/20" />
      </div>
      <div className="lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-border bg-card p-4 lg:block">
          <SidebarSkeleton />
        </aside>
        <main className="flex flex-col gap-4 p-4">
          <KpiRowSkeleton />
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <CardSkeleton className="h-[360px] lg:h-[520px]" />
            </div>
            <div className="lg:col-span-5">
              <CardSkeleton />
            </div>
          </div>
          <CardSkeleton className="h-96" />
        </main>
      </div>
    </div>
  );
}
