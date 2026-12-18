'use client';

import { Loader2 } from 'lucide-react';

import { useUrlTransition } from '@/lib/url-transition';

interface UpdatingIndicatorProps {
  /** Se omitido, usa a transição compartilhada dos hooks de estado na URL. */
  isPending?: boolean;
}

/** Aviso discreto de que o servidor está recalculando os dados após uma mudança. */
export function UpdatingIndicator({ isPending }: UpdatingIndicatorProps) {
  const shared = useUrlTransition();
  const pending = isPending ?? shared.isPending;
  if (!pending) return null;
  return (
    <p
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-1.5 rounded-full bg-navy-950/8 px-3 py-1 text-xs font-medium text-navy-950"
    >
      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
      Atualizando…
    </p>
  );
}
