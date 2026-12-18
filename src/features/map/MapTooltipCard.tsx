'use client';

import { Button } from '@/components/ui/button';
import type { MapDTO } from '@/domain/schemas/dtos';
import { MODALITY_LABELS, UF_LABELS } from '@/domain/taxonomy/labels';
import { formatPercent, pluralize } from '@/lib/format';

interface MapTooltipCardProps {
  state: MapDTO['states'][number];
  /** Mostra a nota de profissionais com atuação em mais de um estado (D31). */
  multiStateNote: boolean;
  /** Toque (sem hover): o cartão ganha o botão "Ver estado" em vez da dica de clique. */
  touch: boolean;
  onEnter: () => void;
}

/** Cartão da UF no nível Brasil (SPEC §14.6): números, natureza jurídica e principais modalidades. */
export function MapTooltipCard({ state, multiStateNote, touch, onEnter }: MapTooltipCardProps) {
  const { uf, centers, professionals, equipmentUnits, byLegalNature, topModalities } = state;

  return (
    <div
      role="status"
      aria-label={`Resumo de ${UF_LABELS[uf]}`}
      className="w-72 rounded-lg border border-border bg-card p-3 text-sm shadow-lg"
    >
      <p className="font-semibold text-navy-950">
        <span className="mr-1.5 rounded bg-navy-800 px-1.5 py-0.5 text-xs text-white">{uf}</span>
        {UF_LABELS[uf]}
      </p>
      <p className="mt-2 flex items-baseline justify-between text-navy-950">
        <span className="font-medium">{pluralize(centers, 'centro')}</span>
        <span className="text-xs text-muted">
          {formatPercent(state.shareOfNationalCenters)} do país
        </span>
      </p>
      <p className="text-xs text-muted">
        {pluralize(professionals, 'profissional', 'profissionais')} ·{' '}
        {pluralize(equipmentUnits, 'equipamento')}
      </p>
      <hr className="my-2 border-border" />
      <p className="text-xs text-navy-950">
        Públicos {byLegalNature.PUBLICO} · Privados {byLegalNature.PRIVADO} · Filantrópicos{' '}
        {byLegalNature.FILANTROPICO}
      </p>
      <p className="mt-1 text-xs text-muted">
        Principais modalidades:{' '}
        {topModalities.length > 0 ? topModalities.map((m) => MODALITY_LABELS[m]).join(', ') : '—'}
      </p>
      {multiStateNote && professionals > 0 && (
        <p className="mt-1 text-[11px] text-muted">
          Profissionais com atuação em mais de um estado contam em cada um.
        </p>
      )}
      <hr className="my-2 border-border" />
      {touch ? (
        <Button size="sm" className="w-full" onClick={onEnter}>
          Ver estado
        </Button>
      ) : (
        <p className="text-xs text-muted">Clique para ver os municípios</p>
      )}
    </div>
  );
}
