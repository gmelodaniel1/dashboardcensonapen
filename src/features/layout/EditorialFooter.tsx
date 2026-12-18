export function EditorialFooter() {
  return (
    <footer className="mt-8 border-t border-border py-5 text-center text-xs leading-relaxed text-ink-muted">
      <p>
        Uma iniciativa da <strong className="font-medium text-ink">Rede NAPeN</strong> (Núcleo de
        Assistência e Pesquisa em Neuromodulação). Os dados são coletados de forma voluntária via
        Google Forms.{' '}
        <a
          href="/api/v1/export?tab=centers&format=csv"
          download
          className="font-medium text-teal underline underline-offset-2 transition-colors hover:text-teal-dark"
        >
          Baixar dados consolidados (CSV)
        </a>
      </p>
    </footer>
  );
}
