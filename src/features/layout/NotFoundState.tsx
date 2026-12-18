import { SearchX } from 'lucide-react';
import Link from 'next/link';

import { buttonVariants } from '@/components/ui/button';

/** Conteúdo do `not-found.tsx` (rota inexistente). */
export function NotFoundState() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <SearchX className="size-10 text-muted" aria-hidden="true" />
      <h1 className="text-xl font-semibold text-navy-950">Página não encontrada</h1>
      <p className="text-sm text-muted">O endereço que você abriu não existe neste dashboard.</p>
      <Link href="/" className={buttonVariants()}>
        Voltar ao dashboard
      </Link>
    </main>
  );
}
