import type { ReactNode } from 'react';

import { Card } from '@/components/ui/card';

export interface KpiCardProps {
  title: string;
  /** Valor principal já formatado (pt-BR). */
  value: string;
  /** Complemento do valor, em corpo menor (ex.: "unidades", "de 27 UFs"). */
  unit?: string;
  /** Linha de detalhe abaixo do valor. */
  detail?: string;
  icon: ReactNode;
}

export function KpiCard({ title, value, unit, detail, icon }: KpiCardProps) {
  return (
    <Card
      role="article"
      aria-label={title}
      className="flex flex-col gap-1.5 border-border bg-white/80 p-4 shadow-none"
    >
      <div className="flex items-center justify-between gap-2 text-ink-muted">
        <h3 className="font-mono text-[11px] font-medium tracking-wider uppercase">{title}</h3>
        <span aria-hidden="true" className="text-teal/80 [&_svg]:size-4">
          {icon}
        </span>
      </div>
      <p className="flex items-baseline gap-1.5 font-serif text-3xl leading-none font-bold text-ink tabular-nums lg:text-4xl">
        <span>{value}</span>
        {unit !== undefined && ' '}
        {unit !== undefined && (
          <span className="font-sans text-xs font-medium text-ink-muted">{unit}</span>
        )}
      </p>
      {detail !== undefined && <p className="text-xs text-ink-muted">{detail}</p>}
    </Card>
  );
}
