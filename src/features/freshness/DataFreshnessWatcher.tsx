'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';

const VERSION_ENDPOINT = '/api/v1/version';
const POLL_INTERVAL_MS = 30_000;

interface DataFreshnessWatcherProps {
  /** Versão dos dados que a página mostra agora (vem do servidor a cada renderização). */
  version: string;
  intervalMs?: number;
  endpoint?: string;
}

/**
 * Atualização quase em tempo real (SPEC §16A.4, D27): consulta `/api/v1/version` a cada 30 s,
 * só com a aba visível, e logo ao voltar para ela. Versão diferente → `router.refresh()`, que
 * renderiza de novo no servidor mantendo filtros, aba e drawer (estão na URL), e avisa com um toast.
 * Falhas de rede são silenciosas: a próxima consulta tenta de novo.
 */
export function DataFreshnessWatcher({
  version,
  intervalMs = POLL_INTERVAL_MS,
  endpoint = VERSION_ENDPOINT,
}: DataFreshnessWatcherProps) {
  const router = useRouter();
  const known = useRef(version);
  const routerRef = useRef(router);

  useEffect(() => {
    known.current = version;
  }, [version]);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let checking = false;
    let cancelled = false;

    async function check(): Promise<void> {
      if (checking) return;
      checking = true;
      try {
        const response = await fetch(endpoint, { cache: 'no-store' });
        if (!response.ok || cancelled) return;
        const body: unknown = await response.json();
        const next =
          typeof body === 'object' && body !== null && 'version' in body
            ? (body as { version: unknown }).version
            : undefined;
        if (typeof next === 'string' && next !== known.current) {
          known.current = next;
          routerRef.current.refresh();
          toast.success('Dados atualizados');
        }
      } catch {
        // rede fora do ar ou resposta inválida: tenta de novo na próxima rodada
      } finally {
        checking = false;
      }
    }

    const stop = (): void => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    const start = (): void => {
      stop();
      timer = setInterval(() => void check(), intervalMs);
    };
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'visible') {
        void check();
        start();
      } else {
        stop();
      }
    };

    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      cancelled = true;
      stop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [intervalMs, endpoint]);

  return null;
}
