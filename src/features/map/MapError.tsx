'use client';

import { TriangleAlert } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface MapErrorProps {
  message?: string;
  onRetry: () => void;
}

/** Falha ao carregar a malha: o card do mapa mostra o erro; o resto da página segue funcionando. */
export function MapError({
  message = 'Não foi possível carregar o mapa.',
  onRetry,
}: MapErrorProps) {
  return (
    <div
      role="alert"
      className="flex h-full min-h-60 flex-col items-center justify-center gap-3 rounded-lg bg-surface p-6 text-center"
    >
      <TriangleAlert className="size-6 text-pillar-inovacao" aria-hidden="true" />
      <p className="text-sm text-navy-950">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}
