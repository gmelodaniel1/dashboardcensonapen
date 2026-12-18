import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/** Barra horizontal de filtros em carregamento. */
export function FilterBarSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Carregando filtros"
      className="flex flex-wrap items-center gap-2 border-b border-border py-3"
    >
      <Skeleton className="h-8 w-32 rounded-md" />
      <Skeleton className="h-8 w-40 rounded-md" />
      <Skeleton className="h-8 w-40 rounded-md" />
      <Skeleton className="h-8 w-40 rounded-md" />
      <Skeleton className="h-8 w-28 rounded-md" />
      <Skeleton className="h-8 w-56 rounded-md sm:ml-auto" />
    </div>
  );
}

/** Facetas em carregamento (sidebar). */
export function SidebarSkeleton() {
  return (
    <div aria-busy="true" aria-label="Carregando filtros" className="flex flex-col gap-5">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      ))}
    </div>
  );
}

/** Card de gráfico/mapa em carregamento. */
export function CardSkeleton({ className = 'h-64' }: { className?: string }) {
  return (
    <Card aria-busy="true" aria-label="Carregando">
      <CardHeader>
        <Skeleton className="h-4 w-40" />
      </CardHeader>
      <CardContent>
        <Skeleton className={`${className} w-full`} />
      </CardContent>
    </Card>
  );
}

/** Diretório em carregamento. */
export function DirectorySkeleton() {
  return (
    <Card aria-busy="true" aria-label="Carregando diretório">
      <CardContent className="flex flex-col gap-3 p-4">
        <Skeleton className="h-9 w-80" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}

/** Mapa editorial em carregamento (sem borda de card). */
export function MapCanvasSkeleton() {
  return (
    <div aria-busy="true" aria-label="Carregando mapa">
      <Skeleton className="h-[380px] w-full rounded-lg lg:h-[540px]" />
    </div>
  );
}

/** Coluna direita tipográfica em carregamento. */
export function EditorialRailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Carregando síntese" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-11 w-24" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-11 w-16" />
        <Skeleton className="h-4 w-56" />
      </div>
      <div className="border-t border-border pt-4">
        <Skeleton className="mb-3 h-3 w-44" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-3 w-48" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
