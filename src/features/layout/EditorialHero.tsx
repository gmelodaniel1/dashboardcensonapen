export function EditorialHero() {
  return (
    <section aria-labelledby="hero-title" className="border-b border-border pt-2 pb-6">
      <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-ink-muted uppercase">
        III Censo • Rede NAPeN
      </p>
      <h1
        id="hero-title"
        className="mt-2 font-serif text-3xl leading-[1.12] font-bold tracking-tight text-ink sm:text-4xl lg:text-[2.65rem]"
      >
        Onde está a neuromodulação no Brasil?
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-base">
        Clínicas, hospitais e laboratórios de pesquisa que aplicam técnicas não invasivas (EMT,
        ETCC, taVNS e afins), reunidos a partir do cadastro voluntário dos serviços.
      </p>
    </section>
  );
}
