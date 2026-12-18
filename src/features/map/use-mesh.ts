'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Topology } from 'topojson-specification';

import type { MeshLoader } from './geo/load-mesh';

export type MeshState =
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'ready'; topology: Topology };

interface Settled {
  /** Qual requisição produziu este resultado (caminho + tentativa). */
  key: string;
  state: Exclude<MeshState, { status: 'loading' }>;
}

/**
 * Carrega uma malha (com cache no `loader`) e expõe `retry` para o botão "Tentar novamente".
 * "Carregando" é DERIVADO (ainda não há resultado para a requisição atual), então o efeito só
 * atualiza o estado quando a resposta chega.
 */
export function useMesh(path: string, loader: MeshLoader): MeshState & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled | null>(null);
  const key = `${path}#${attempt}`;

  useEffect(() => {
    let cancelled = false;
    loader(path)
      .then((topology) => {
        if (!cancelled) setSettled({ key, state: { status: 'ready', topology } });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const wrapped = error instanceof Error ? error : new Error(String(error));
        setSettled({ key, state: { status: 'error', error: wrapped } });
      });
    return () => {
      cancelled = true;
    };
  }, [key, path, loader]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const state: MeshState = settled?.key === key ? settled.state : { status: 'loading' };
  return { ...state, retry };
}
