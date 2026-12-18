import { ExternalLink, Plus } from 'lucide-react';

interface AboutCensusSectionProps {
  formUrl?: string;
}

const MAPPING_AXES = [
  {
    kicker: 'Cobertura territorial',
    title: 'Onde estão os serviços',
    text: 'Distribuição por região, estado e município padronizado segundo o IBGE.',
  },
  {
    kicker: 'Técnicas e estrutura',
    title: 'Modalidades e equipamentos',
    text: 'Técnicas empregadas (ETCC/tDCS, EMT/rTMS, tACS, tRNS, taVNS, FES, entre outras), número de aplicadores e equipamentos.',
  },
  {
    kicker: 'Perfil clínico',
    title: 'Condições, equipe e público',
    text: 'Condições clínicas atendidas, categorias profissionais aplicadoras e faixas etárias (crianças, adolescentes, adultos e idosos).',
  },
  {
    kicker: 'Gestão e acesso',
    title: 'Natureza e portas de entrada',
    text: 'Natureza do serviço (público, privado, filantrópico ou misto), pilares de atuação e formas de acesso (SUS, pesquisa, particular, convênio ou gratuito).',
  },
] as const;

export function AboutCensusSection({ formUrl }: AboutCensusSectionProps = {}) {
  const resolvedFormUrl = (formUrl ?? process.env.NEXT_PUBLIC_CENSUS_FORM_URL)?.trim();

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-10 py-4">
      <header className="border-b border-border pb-6">
        <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-ink-muted uppercase">
          Iniciativa institucional • Rede NAPeN
        </p>
        <h1 className="mt-2 font-serif text-3xl leading-[1.15] font-bold tracking-tight text-ink sm:text-4xl">
          Sobre o III Censo da Rede NAPeN
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">
          Fundada em junho de 2018, a{' '}
          <strong className="font-medium text-ink">
            Rede NAPeN (Núcleo de Assistência e Pesquisa em Neuromodulação)
          </strong>{' '}
          reúne clínicas, hospitais, pesquisadores e laboratórios universitários dedicados à
          neuromodulação não invasiva no Brasil. O III Censo oferece um retrato contínuo e aberto
          desses serviços em todo o país.
        </p>
      </header>

      <section aria-labelledby="about-maps-heading" className="flex flex-col gap-4">
        <h2 id="about-maps-heading" className="font-serif text-xl font-semibold text-ink">
          O que o III Censo mapeia
        </h2>
        <div className="grid gap-6 sm:grid-cols-2">
          {MAPPING_AXES.map((axis) => (
            <div key={axis.kicker} className="border-t border-border pt-4">
              <p className="font-mono text-[11px] font-medium tracking-wider text-teal uppercase">
                {axis.kicker}
              </p>
              <h3 className="mt-1 font-serif text-base font-semibold text-ink">{axis.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{axis.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="about-who-heading"
        className="flex flex-col gap-2 border-t border-border pt-6"
      >
        <h2 id="about-who-heading" className="font-serif text-xl font-semibold text-ink">
          Quem pode participar
        </h2>
        <p className="text-sm leading-relaxed text-ink-muted">
          Podem participar serviços públicos e do SUS, hospitais, clínicas privadas, consultórios,
          núcleos de inovação e laboratórios ligados a instituições de ensino ou pesquisa — em pleno
          funcionamento ou em fase de implantação, tenham ou não vínculo prévio com a Rede NAPeN.
        </p>
      </section>

      <section
        id="participar"
        aria-labelledby="about-join-heading"
        className="flex flex-col gap-4 border-t border-border pt-6"
      >
        <h2 id="about-join-heading" className="font-serif text-xl font-semibold text-ink">
          Como cadastrar ou atualizar um serviço
        </h2>
        <p className="text-sm leading-relaxed text-ink-muted">
          A participação é voluntária e contínua por meio do formulário oficial do III Censo. Caso
          um serviço envie uma atualização, o registro mais recente substitui automaticamente o
          anterior. No próprio formulário, cada equipe escolhe se autoriza a divulgação nominal no
          mapa ou apenas a participação nas estatísticas gerais.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-1">
          {resolvedFormUrl ? (
            <a
              href={resolvedFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-teal px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-dark"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Responder ao III Censo
            </a>
          ) : (
            <p className="text-xs text-ink-muted">
              O formulário oficial de cadastro é divulgado pelos canais institucionais da Rede
              NAPeN.
            </p>
          )}
          <a
            href="https://www.neuromodulation-net.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-teal underline underline-offset-2 hover:text-teal-dark"
          >
            Site institucional da Rede NAPeN
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </div>
      </section>
    </article>
  );
}
