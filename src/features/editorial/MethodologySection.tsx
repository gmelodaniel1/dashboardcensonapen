import { Download } from 'lucide-react';

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Coleta contínua pelo formulário oficial',
    description:
      'As respostas enviadas no formulário do III Censo alimentam diretamente a base da Rede NAPeN e atualizam o mapa conforme novos cadastros são validados.',
  },
  {
    step: '02',
    title: 'Verificação de consentimento',
    description:
      'Apenas respostas com concordância explícita com os termos de participação e uso de dados do Censo são incorporadas ao levantamento.',
  },
  {
    step: '03',
    title: 'Deduplicação automática',
    description:
      'Envios repetidos de um mesmo serviço são consolidados pelo CNPJ (usado somente para conferência interna, nunca divulgado) ou pela combinação serviço e município/UF, mantendo sempre a resposta mais recente.',
  },
  {
    step: '04',
    title: 'Padronização geográfica (IBGE)',
    description:
      'Os municípios informados no formulário são padronizados pelo código oficial de 7 dígitos do IBGE, garantindo consistência nas contagens por estado e região.',
  },
] as const;

export function MethodologySection() {
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-10 py-4">
      <header className="border-b border-border pb-6">
        <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-ink-muted uppercase">
          Transparência de dados • LGPD
        </p>
        <h1 className="mt-2 font-serif text-3xl leading-[1.15] font-bold tracking-tight text-ink sm:text-4xl">
          Metodologia e Privacidade
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          As respostas recebidas no III Censo passam por conferência de consentimento, deduplicação,
          padronização geográfica e remoção de dados sensíveis antes de compor o mapa e as
          estatísticas públicas.
        </p>
      </header>

      <section aria-labelledby="methodology-flow-heading" className="flex flex-col gap-4">
        <h2 id="methodology-flow-heading" className="font-serif text-xl font-semibold text-ink">
          Como os dados são tratados
        </h2>
        <ol className="flex flex-col divide-y divide-border border-y border-border">
          {PIPELINE_STEPS.map((item) => (
            <li key={item.step} className="grid gap-2 py-4 sm:grid-cols-[3.5rem_1fr] sm:gap-4">
              <span className="font-mono text-sm font-semibold text-teal">{item.step}</span>
              <div>
                <h3 className="font-serif text-base font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{item.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="methodology-lgpd-heading" className="flex flex-col gap-4">
        <h2 id="methodology-lgpd-heading" className="font-serif text-xl font-semibold text-ink">
          Privacidade e conformidade LGPD
        </h2>
        <div className="grid gap-6 border-t border-border pt-5 sm:grid-cols-2">
          <div>
            <h3 className="font-serif text-base font-semibold text-ink">
              Dados estritamente protegidos
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              E-mail pessoal e vínculo do respondente, CNPJ, CNES, data exata de envio e campos
              abertos de texto livre (&ldquo;Outra&rdquo;) permanecem restritos ao controle interno
              e nunca são exibidos no painel nem incluídos nos arquivos para download.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-base font-semibold text-ink">
              Separação de visibilidade no mapa
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Somente serviços que autorizam explicitamente a divulgação exibem nome, localização e
              contatos no mapa e no diretório. Serviços sem essa autorização têm a identidade
              suprimida na origem e entram apenas nos totais gerais, gráficos e somas por estado.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="methodology-export-heading"
        className="flex flex-col gap-3 border-t border-border pt-6"
      >
        <h2 id="methodology-export-heading" className="font-serif text-xl font-semibold text-ink">
          Dados abertos e exportação
        </h2>
        <p className="text-sm leading-relaxed text-ink-muted">
          Os arquivos abaixo incluem apenas os serviços com divulgação pública autorizada e estão
          disponíveis em formato aberto:
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="/api/v1/export?tab=centers&format=csv"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-teal/50 hover:bg-paper-alt/60"
          >
            <Download className="size-3.5 text-teal" aria-hidden="true" />
            Baixar CSV consolidado
          </a>
          <a
            href="/api/v1/export?tab=centers&format=json"
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-teal/50 hover:bg-paper-alt/60"
          >
            <Download className="size-3.5 text-teal" aria-hidden="true" />
            Baixar JSON
          </a>
        </div>
      </section>
    </article>
  );
}
