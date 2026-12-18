import type {
  ISheetSource,
  SheetRevision,
  SheetTab,
} from '@/server/repositories/spreadsheet/ISheetSource';

/**
 * Fonte de planilha em memória para os testes (SPEC §17.7): nunca toca a rede. Permite trocar as
 * abas (a revisão muda sozinha), fazer a leitura falhar e contar as chamadas.
 */
export class FakeSheetSource implements ISheetSource {
  failing: Error | null = null;
  revisionReads = 0;
  tabReads = 0;
  private revisionNumber = 1;

  constructor(
    private tabs: SheetTab[],
    private modifiedAt = '2026-11-12T10:00:00Z',
  ) {}

  /** Simula uma edição na planilha. */
  setTabs(tabs: SheetTab[], modifiedAt?: string): void {
    this.tabs = tabs;
    this.revisionNumber += 1;
    if (modifiedAt) this.modifiedAt = modifiedAt;
  }

  getRevision(): Promise<SheetRevision> {
    this.revisionReads += 1;
    if (this.failing) return Promise.reject(this.failing);
    return Promise.resolve({ revision: `r${this.revisionNumber}`, modifiedAt: this.modifiedAt });
  }

  readTabs(names: readonly string[]): Promise<SheetTab[]> {
    this.tabReads += 1;
    if (this.failing) return Promise.reject(this.failing);
    const wanted = new Set(names);
    return Promise.resolve(structuredClone(this.tabs.filter((t) => wanted.has(t.name))));
  }
}
