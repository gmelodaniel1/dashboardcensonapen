import 'server-only';

import { parseDirectoryQuery, parseFilters } from '@/domain/filters/parse';
import type { DashboardFilters } from '@/domain/schemas/filters';
import { DirectoryTab, type DirectoryQuery } from '@/domain/schemas/filters';

import { HttpError } from './responses';

export interface ParsedRequest {
  /** Filtros inválidos são descartados em silêncio (SPEC §6.1): nunca geram erro. */
  filters: DashboardFilters;
  directory: DirectoryQuery;
}

export function parseApiRequest(request: Request): ParsedRequest {
  const params = new URL(request.url).searchParams;
  return { filters: parseFilters(params), directory: parseDirectoryQuery(params) };
}

export type ExportFormat = 'csv' | 'json';

/**
 * `tab` e `format` do export. Ausentes usam os padrões (`centers`, `csv`); presentes e inválidos
 * geram 400 `BAD_REQUEST` (as ÚNICAS entradas que podem gerar 400 na API).
 */
export function parseExportParams(request: Request): { tab: DirectoryTab; format: ExportFormat } {
  const params = new URL(request.url).searchParams;

  const rawTab = params.get('tab');
  const tab = rawTab === null ? ('centers' as const) : DirectoryTab.safeParse(rawTab).data;
  if (tab === undefined) {
    throw new HttpError(
      'BAD_REQUEST',
      `tab inválida: use ${DirectoryTab.options.join(', ')}.`,
      400,
    );
  }

  const rawFormat = params.get('format');
  if (rawFormat !== null && rawFormat !== 'csv' && rawFormat !== 'json') {
    throw new HttpError('BAD_REQUEST', 'format inválido: use csv ou json.', 400);
  }

  return { tab, format: rawFormat ?? 'csv' };
}
