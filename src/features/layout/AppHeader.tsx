import { Plus } from 'lucide-react';
import Image from 'next/image';
import type { ReactNode } from 'react';

interface AppHeaderProps {
  /** Navegação principal em abas (`HeaderNav`). */
  nav?: ReactNode;
  /** Campo de busca opcional. */
  search?: ReactNode;
  /** Ações à direita, como o menu de exportação. */
  actions?: ReactNode;
  /** Texto do indicador discreto à direita. */
  statusLabel?: string;
  /** URL externa do formulário de cadastro (padrão: `NEXT_PUBLIC_CENSUS_FORM_URL`). */
  formUrl?: string;
}

export function AppHeader({ nav, search, actions, statusLabel, formUrl }: AppHeaderProps) {
  const resolvedFormUrl = (formUrl ?? process.env.NEXT_PUBLIC_CENSUS_FORM_URL)?.trim();
  const isExternalForm = Boolean(resolvedFormUrl);
  const ctaHref = resolvedFormUrl || '/?view=sobre#participar';

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white/95 text-ink backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2 sm:gap-x-6 sm:px-4 sm:py-2.5 lg:min-h-[var(--header-height)] lg:flex-nowrap lg:px-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Image
            src="/brand/napen-mark.png"
            alt="Logo da Rede NAPeN"
            width={35}
            height={40}
            loading="eager"
            className="h-9 w-[32px] shrink-0 object-contain sm:h-10 sm:w-[35px]"
          />
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-semibold text-ink sm:text-xs">
              Núcleo de Assistência e
              <br />
              Pesquisa em Neuromodulação
            </p>
          </div>
          <span className="hidden h-7 w-px bg-border sm:inline-block" aria-hidden="true" />
          <p className="hidden font-mono text-[10px] leading-tight tracking-wider text-ink-muted uppercase sm:block">
            CENSO NACIONAL DE
            <br />
            NEUROMODULAÇÃO
          </p>
        </div>

        {nav && (
          <div className="order-3 w-full border-t border-border/60 pt-0.5 lg:order-none lg:w-auto lg:border-t-0 lg:pt-0">
            {nav}
          </div>
        )}

        {search && <div className="order-4 w-full md:order-none md:w-auto md:flex-1">{search}</div>}

        <div className="ml-auto flex shrink-0 items-center gap-3 lg:ml-0">
          {statusLabel && (
            <span className="hidden items-center gap-1.5 text-xs whitespace-nowrap text-ink-muted xl:inline-flex">
              <span className="size-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
              <span>{statusLabel}</span>
            </span>
          )}
          {actions}
          <a
            href={ctaHref}
            target={isExternalForm ? '_blank' : undefined}
            rel={isExternalForm ? 'noopener noreferrer' : undefined}
            className="inline-flex items-center gap-1 rounded-md bg-teal px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-teal-dark sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Cadastrar Serviço
          </a>
        </div>
      </div>
    </header>
  );
}
