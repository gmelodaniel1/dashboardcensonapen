import type { ExportEnvelopeDTO } from '@/domain/schemas/dtos';
import type { DashboardFilters, DirectoryTab } from '@/domain/schemas/filters';

export interface ExportJsonInput {
  generatedAt: string;
  filters: DashboardFilters;
  tab: DirectoryTab;
  items: ExportEnvelopeDTO['items'];
}

/**
 * Envelope do export em JSON (SPEC §15). Na aba `centers` os itens são o `CenterDetailDTO` completo.
 * Devolve o objeto; quem responde HTTP serializa.
 */
export function toExportJson({
  generatedAt,
  filters,
  tab,
  items,
}: ExportJsonInput): ExportEnvelopeDTO {
  return { generatedAt, filters, tab, total: items.length, items };
}
