'use client';

import {
  createContext,
  useContext,
  useTransition,
  type ReactNode,
  type TransitionStartFunction,
} from 'react';

interface UrlTransition {
  isPending: boolean;
  startTransition: TransitionStartFunction;
}

const UrlTransitionContext = createContext<UrlTransition | null>(null);

/**
 * Compartilha UMA transição de React entre todos os hooks de estado na URL. Assim, qualquer
 * mudança de filtro, página ou aba liga o mesmo `isPending` (o indicador "Atualizando…").
 */
export function UrlTransitionProvider({ children }: { children: ReactNode }) {
  const [isPending, startTransition] = useTransition();
  return (
    <UrlTransitionContext.Provider value={{ isPending, startTransition }}>
      {children}
    </UrlTransitionContext.Provider>
  );
}

/** Transição compartilhada; sem provedor, cada hook usa a sua própria (útil em testes isolados). */
export function useUrlTransition(): UrlTransition {
  const shared = useContext(UrlTransitionContext);
  const [isPending, startTransition] = useTransition();
  return shared ?? { isPending, startTransition };
}
