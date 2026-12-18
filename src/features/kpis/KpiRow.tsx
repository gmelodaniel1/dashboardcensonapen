import { Building2, Cpu, MapPinned, Users } from 'lucide-react';

import type { DashboardKpisDTO } from '@/domain/schemas/dtos';
import { formatNumber, formatPercent, pluralize } from '@/lib/format';

import { KpiCard } from './KpiCard';

/** As quatro métricas do topo (SPEC §8.1). Só formata: os números já vêm calculados do servidor. */
export function KpiRow({ kpis }: { kpis: DashboardKpisDTO }) {
  const { centers, professionals, equipment, coverage } = kpis;
  const share = (count: number) => formatPercent(count / centers.total);

  return (
    <section aria-label="Indicadores">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          title="Serviços"
          value={formatNumber(centers.total)}
          detail={`Públicos ${share(centers.byLegalNature.PUBLICO)} · Privados ${share(centers.byLegalNature.PRIVADO)} · Filantrópicos ${share(centers.byLegalNature.FILANTROPICO)}${centers.byLegalNature.MISTO > 0 ? ` · Mistos ${share(centers.byLegalNature.MISTO)}` : ''}`}
          icon={<Building2 />}
        />
        <KpiCard
          title="Aplicadores"
          value={formatNumber(professionals.total)}
          detail={
            professionals.withLattesOrOrcid > 0
              ? `${formatNumber(professionals.withLattesOrOrcid)} com Lattes/ORCID`
              : 'Profissionais aplicando técnicas'
          }
          icon={<Users />}
        />
        <KpiCard
          title="Equipamentos"
          value={formatNumber(equipment.units)}
          unit={equipment.units === 1 ? 'unidade' : 'unidades'}
          detail={
            equipment.distinctModels > 0
              ? pluralize(equipment.distinctModels, 'modelo distinto', 'modelos distintos')
              : 'Total declarado no Censo'
          }
          icon={<Cpu />}
        />
        <KpiCard
          title="Cobertura"
          value={formatNumber(coverage.states)}
          unit={`de ${coverage.totalStates} UFs`}
          detail={pluralize(coverage.cities, 'município')}
          icon={<MapPinned />}
        />
      </div>
    </section>
  );
}
