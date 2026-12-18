import 'server-only';

import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import { RepositoryError } from '@/server/repositories/INapenDataRepository';

import type { ISheetSource, SheetRevision, SheetTab } from './ISheetSource';
import { FORMS_DEFAULT_TAB_NAME } from './forms-to-dataset';

/** Parser CSV compatível com RFC 4180 (suporta aspas, vírgulas internas, quebras de linha e BOM). */
export function parseCsvGrid(content: string): string[][] {
  const text = content.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i] ?? '';
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/**
 * Fonte local de planilha CSV (exportação direta do Google Forms).
 * A revisão muda automaticamente quando o arquivo é alterado em disco.
 */
export class CsvSheetSource implements ISheetSource {
  private readonly filePath: string;
  private readonly tabName: string;

  constructor(filePath: string, tabName: string = FORMS_DEFAULT_TAB_NAME) {
    this.filePath = path.resolve(filePath);
    this.tabName = tabName;
  }

  async getRevision(): Promise<SheetRevision> {
    try {
      const info = await stat(this.filePath);
      return {
        revision: `csv:${Math.trunc(info.mtimeMs)}:${info.size}`,
        modifiedAt: info.mtime.toISOString(),
      };
    } catch (error) {
      throw new RepositoryError(`Arquivo CSV não encontrado em "${this.filePath}".`, {
        cause: error,
      });
    }
  }

  async readTabs(_names: readonly string[]): Promise<SheetTab[]> {
    let raw: string;
    try {
      raw = await readFile(this.filePath, 'utf8');
    } catch (error) {
      throw new RepositoryError(`Não foi possível ler o CSV em "${this.filePath}".`, {
        cause: error,
      });
    }

    const grid = parseCsvGrid(raw);
    const [header = [], ...dataRows] = grid;
    return [
      {
        name: this.tabName,
        header,
        rows: dataRows.map((cells, idx) => ({ rowNumber: idx + 2, cells })),
      },
    ];
  }
}
