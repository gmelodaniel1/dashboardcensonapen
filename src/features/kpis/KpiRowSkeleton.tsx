import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/** Estado de carregamento dos KPIs (mesma grade do `KpiRow`, para a página não "pular"). */
export function KpiRowSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Carregando indicadores"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} className="flex flex-col gap-2 p-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-3 w-full" />
        </Card>
      ))}
    </div>
  );
}
