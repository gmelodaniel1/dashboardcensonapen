import { serializeFilters } from '@/domain/filters/parse';
import type { DashboardFilters, DirectoryTab } from '@/domain/schemas/filters';

export type ExportFormat = 'csv' | 'json';

/**
 * URL de download do export (SPEC §15, D17): a aba ativa com TODOS os filtros, sem paginação.
 * O navegador baixa direto da API (`<a href download>`); não há `fetch` no cliente.
 */
export function buildExportUrl(
  filters: DashboardFilters,
  tab: DirectoryTab,
  format: ExportFormat,
): string {
  const params = serializeFilters(filters);
  params.set('tab', tab);
  params.set('format', format);
  return `/api/v1/export?${params.toString()}`;
}
