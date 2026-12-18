'use client';

import { ChevronRight } from 'lucide-react';

import type { DashboardKpisDTO, RecentCenterDTO } from '@/domain/schemas/dtos';
import { LEGAL_NATURE_LABELS, MODALITY_LABELS } from '@/domain/taxonomy/labels';
import { formatDate, formatNumber, formatPercent, pluralize } from '@/lib/format';
import { useCenterDrawer } from '@/lib/url-state';

interface EditorialSummaryRailProps {
  kpis: DashboardKpisDTO;
  recentCenters: readonly RecentCenterDTO[];
}

export function EditorialSummaryRail({ kpis, recentCenters }: EditorialSummaryRailProps) {
  const { open } = useCenterDrawer();
  const { centers, professionals, equipment, coverage } = kpis;
  const { byLegalNature } = centers;

  const publicShare =
    centers.total > 0
      ? (byLegalNature.PUBLICO + byLegalNature.FILANTROPICO) / centers.total
      : Number.NaN;
  const privateShare =
    centers.total > 0 ? (byLegalNature.PRIVADO + byLegalNature.MISTO) / centers.total : Number.NaN;

  const hiddenByLgpd = Math.max(0, centers.total - centers.publicTotal);

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Síntese nacional" className="flex flex-col gap-5">
        <div>
          <p className="font-serif text-4xl leading-none font-bold tracking-tight text-ink tabular-nums lg:text-5xl">
            {formatNumber(centers.total)}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            {centers.total === 1
              ? 'Serviço cadastrado no Censo'
              : 'Serviços cadastrados no Censo'}
          </p>
          {hiddenByLgpd > 0 && (
            <p className="mt-1 font-mono text-[11px] text-ink-muted">
              {pluralize(centers.publicTotal, 'visível', 'visíveis')} no mapa ·{' '}
              {pluralize(hiddenByLgpd, 'apenas agregado', 'apenas agregados')}
            </p>
          )}
        </div>

        <div>
          <p className="font-serif text-4xl leading-none font-bold tracking-tight text-ink tabular-nums lg:text-5xl">
            {formatNumber(coverage.states)}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            {coverage.states === 1
              ? 'Estado com atendimento mapeado'
              : 'Estados com atendimento mapeado'}{' '}
            · {pluralize(coverage.cities, 'município')}
          </p>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-border pt-4">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink">
            <span>
              <strong className="font-mono font-semibold">{formatPercent(publicShare)}</strong>{' '}
              Público &amp; Filantrópico
            </span>
            <span aria-hidden="true" className="text-border">
              |
            </span>
            <span>
              <strong className="font-mono font-semibold">{formatPercent(privateShare)}</strong>{' '}
              Privado &amp; Misto
            </span>
          </p>
          <p className="font-mono text-xs text-ink-muted">
            {pluralize(professionals.total, 'aplicador', 'aplicadores')} ·{' '}
            {pluralize(equipment.units, 'equipamento')}
          </p>
        </div>
      </section>

      <section aria-labelledby="recent-centers-heading" className="border-t border-border pt-5">
        <h2
          id="recent-centers-heading"
          className="font-mono text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase"
        >
          Últimos cadastros validados
        </h2>

        {recentCenters.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">
            Nenhum serviço listado corresponde aos filtros atuais.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col divide-y divide-border/60">
            {recentCenters.map((item) => {
              const title = item.acronym ? `${item.name} (${item.acronym})` : item.name;
              const modalities = item.modalities
                .slice(0, 2)
                .map((m) => MODALITY_LABELS[m]);
              const locationLine = `${item.city}, ${item.stateCode} · ${LEGAL_NATURE_LABELS[item.legalNature]}`;
              const detailLine = [
                ...(modalities.length > 0 ? [modalities.join(', ')] : []),
                formatDate(item.updatedAt),
              ].join(' · ');

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => void open(item.id)}
                    className="group flex w-full items-center justify-between gap-2 py-3 text-left transition-colors"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm font-semibold text-ink transition-colors group-hover:text-teal">
                        {title}
                      </span>
                      <span className="text-xs text-ink-muted">{locationLine}</span>
                      <span className="font-mono text-[11px] text-ink-muted/90">{detailLine}</span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-ink-muted/40 transition-transform group-hover:translate-x-0.5 group-hover:text-teal"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
