import type { NapenDataset } from '@/domain/schemas/entities';

import type { SheetTab } from './ISheetSource';
import { SHEET_TABS, type TabKey } from './sheet-template';

function getPath(source: unknown, path: readonly string[]): unknown {
  return path.reduce<unknown>(
    (cursor, key) =>
      typeof cursor === 'object' && cursor !== null
        ? (cursor as Record<string, unknown>)[key]
        : undefined,
    source,
  );
}

/**
 * O inverso de `rowsToDataset`: o dataset vira as abas da planilha, com rótulos pt-BR.
 * Usado para gerar a planilha-modelo (T37) e no teste de ida e volta (G9).
 */
export function datasetToRows(dataset: NapenDataset): SheetTab[] {
  return SHEET_TABS.map((spec) => {
    const entities: readonly unknown[] = dataset[spec.key satisfies TabKey];
    return {
      name: spec.sheetName,
      header: spec.columns.map((c) => c.name),
      rows: entities.map((entity, index) => ({
        rowNumber: index + 2,
        cells: spec.columns.map((c) => c.format(getPath(entity, c.path))),
      })),
    };
  });
}
