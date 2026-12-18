'use client';

import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface BreadcrumbProps {
  stateName: string;
  onBack: () => void;
  compact?: boolean;
}

/** "Brasil › Pernambuco" + botão "← Brasil" (remove o filtro de UF). */
export function Breadcrumb({ stateName, onBack, compact = false }: BreadcrumbProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <nav aria-label="Nível do mapa" className="text-sm text-muted">
        <ol className="flex items-center gap-1.5">
          <li>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 font-medium text-teal hover:underline"
            >
              {compact && <ArrowLeft className="size-3.5" aria-hidden="true" />}
              Brasil
            </button>
          </li>
          <li aria-hidden="true">›</li>
          <li aria-current="page" className="font-medium text-navy-950">
            {stateName}
          </li>
        </ol>
      </nav>
      {!compact && (
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Brasil
        </Button>
      )}
    </div>
  );
}
