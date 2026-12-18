'use client';

import { TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';

interface ErrorStateProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/** Conteúdo do `error.tsx`: mensagem amigável + "Tentar novamente". O detalhe técnico só vai ao log. */
export function ErrorState({ error, reset }: ErrorStateProps) {
  useEffect(() => {
    console.error('[página] erro ao carregar os dados', error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <div role="alert" className="flex flex-col items-center gap-3">
        <TriangleAlert className="size-10 text-pillar-inovacao" aria-hidden="true" />
        <h1 className="text-xl font-semibold text-navy-950">Não foi possível carregar os dados</h1>
        <p className="text-sm text-muted">
          A fonte de dados está temporariamente indisponível. Tente novamente em instantes.
        </p>
        {error.digest !== undefined && (
          <p className="text-xs text-muted">Código do erro: {error.digest}</p>
        )}
      </div>
      <Button onClick={reset}>Tentar novamente</Button>
    </main>
  );
}
