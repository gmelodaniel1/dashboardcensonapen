type RawSearchParams = Record<string, string | string[] | undefined>;

/**
 * Query string com a MESMA busca, mas com `page` corrigido (SPEC §11.4: `page` acima do total
 * volta para a última página, e o ajuste vale também para a URL). Página 1 omite o param.
 */
export function withCorrectedPage(searchParams: RawSearchParams, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === 'page' || value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) params.append(key, item);
  }
  if (page > 1) params.set('page', String(page));
  return params.toString();
}
