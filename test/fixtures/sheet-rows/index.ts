import type { SheetTab } from '@/server/repositories/spreadsheet/ISheetSource';
import { datasetToRows } from '@/server/repositories/spreadsheet/dataset-to-rows';

import { miniDataset } from '../mini-dataset';

/** Monta uma aba à mão: a primeira linha de dados é a linha 2 da planilha. */
export function tab(name: string, header: string[], rows: string[][]): SheetTab {
  return {
    name,
    header,
    rows: rows.map((cells, i) => ({ rowNumber: i + 2, cells })),
  };
}

/** As 5 abas do `miniDataset` como a planilha as mostraria (todas válidas). */
export function validTabs(): SheetTab[] {
  return datasetToRows(miniDataset);
}

export function tabNamed(tabs: SheetTab[], name: string): SheetTab {
  const found = tabs.find((t) => t.name === name);
  if (!found) throw new Error(`aba ${name} não existe no fixture`);
  return found;
}

/** Troca o valor de uma célula (por nome de coluna) numa cópia das abas. */
export function withCell(
  tabs: SheetTab[],
  tabName: string,
  rowNumber: number,
  column: string,
  value: string,
): SheetTab[] {
  const copy = structuredClone(tabs);
  const t = tabNamed(copy, tabName);
  const col = t.header.indexOf(column);
  const row = t.rows.find((r) => r.rowNumber === rowNumber);
  if (col < 0 || !row) throw new Error(`célula inexistente: ${tabName}!${column}${rowNumber}`);
  row.cells[col] = value;
  return copy;
}

/** Troca uma aba inteira (pelo nome) numa cópia das abas. */
export function withTab(tabs: SheetTab[], replacement: SheetTab): SheetTab[] {
  return tabs.map((t) => (t.name === replacement.name ? replacement : t));
}
