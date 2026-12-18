import { Building2, Cpu, MapPinned, Users } from 'lucide-react';

import type { DashboardKpisDTO } from '@/domain/schemas/dtos';
import { formatNumber, formatPercent, pluralize } from '@/lib/format';

import { KpiCard } from './KpiCard';

/** As quatro métricas do topo (SPEC §8.1). Só formata: os números já vêm calculados do servidor. */
export function KpiRow({ kpis }: { kpis: DashboardKpisDTO }) {
  const { centers, professionals, equipment, coverage } = kpis;
  const share = (count: number) => formatPercent(count / centers.total);
  const privateCount = centers.total - centers.publicTotal;

  return (
    <section aria-label="Indicadores" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 border-b border-border pb-3">
        <p className="font-serif text-base text-ink lg:text-lg">
          Atualmente{' '}
          <strong className="font-mono font-semibold text-petrol">
            {formatNumber(centers.total)}
          </strong>{' '}
          {centers.total === 1 ? 'serviço mapeado' : 'serviços mapeados'} em{' '}
          <strong className="font-mono font-semibold text-petrol">
            {formatNumber(coverage.states)}
          </strong>{' '}
          {coverage.states === 1 ? 'estado' : 'estados'} e{' '}
          <strong className="font-mono font-semibold text-petrol">
            {formatNumber(coverage.cities)}
          </strong>{' '}
          {coverage.cities === 1 ? 'município' : 'municípios'}.
        </p>
        {privateCount > 0 && (
          <p className="font-mono text-xs text-ink-muted">
            {pluralize(centers.publicTotal, 'com divulgação pública', 'com divulgação pública')} ·{' '}
            {pluralize(privateCount, 'apenas nos totais agregados', 'apenas nos totais agregados')}
          </p>
        )}
      </div>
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
