/** Uma aba lida da planilha: cabeçalho + linhas com o número da linha na planilha (1-based). */
export interface SheetTab {
  name: string;
  header: string[];
  rows: { rowNumber: number; cells: string[] }[];
}

export interface SheetRevision {
  /** Muda a cada edição (Drive: `version`). */
  revision: string;
  /** ISO 8601 (Drive: `modifiedTime`). */
  modifiedAt: string;
}

/** Único ponto que conhece o provedor da planilha (SPEC §16A.1, D22). */
export interface ISheetSource {
  getRevision(): Promise<SheetRevision>;
  /** Valores FORMATADOS, como o usuário vê. Abas ausentes simplesmente não vêm na resposta. */
  readTabs(names: readonly string[]): Promise<SheetTab[]>;
}
