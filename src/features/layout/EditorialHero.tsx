export function EditorialHero() {
  return (
    <section aria-labelledby="hero-title" className="border-b border-border pt-2 pb-6">
      <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-ink-muted uppercase">
        Mapeamento colaborativo nacional • Rede NAPeN
      </p>
      <h1
        id="hero-title"
        className="mt-2 font-serif text-3xl leading-[1.12] font-bold tracking-tight text-ink sm:text-4xl lg:text-[2.65rem]"
      >
        Onde está a neuromodulação no Brasil?
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-base">
        Mapeamento nacional contínuo de clínicas, hospitais e centros de pesquisa que oferecem
        neuromodulação não invasiva (EMT, ETCC, taVNS e outras técnicas) no Brasil. Dados enviados
        pela comunidade clínica e científica, atualizados continuamente.
      </p>
    </section>
  );
}
