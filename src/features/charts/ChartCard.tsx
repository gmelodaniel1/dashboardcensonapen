import type { ReactNode } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ChartCardProps {
  title: string;
  description?: string;
  /** Controles no topo do card (ex.: alternância Região/UF). */
  actions?: ReactNode;
  children: ReactNode;
}

export function ChartCard({ title, description, actions, children }: ChartCardProps) {
  return (
    <Card className="flex flex-col border-border bg-white/85 shadow-none">
      <CardHeader className="flex-row items-start justify-between gap-2 pb-2">
        <div className="min-w-0">
          <CardTitle className="font-serif text-base font-semibold text-ink">{title}</CardTitle>
          {description !== undefined && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
        </div>
        {actions}
      </CardHeader>
      <CardContent className="flex-1 pt-2">{children}</CardContent>
    </Card>
  );
}
