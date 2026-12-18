import { formatDateTime } from '@/lib/format';

/** Faixa discreta quando a fonte caiu e estamos mostrando o último dataset válido (D26). */
export function StaleDataBanner({ updatedAt }: { updatedAt: string }) {
  return (
    <p
      role="status"
      className="rounded-lg border border-pillar-inovacao/30 bg-pillar-inovacao/10 px-4 py-2 text-sm text-navy-950"
    >
      Exibindo dados de {formatDateTime(updatedAt)} — a planilha está temporariamente indisponível
    </p>
  );
}
