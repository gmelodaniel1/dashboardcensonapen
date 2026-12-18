import type { DatasetSnapshot, SnapshotCache } from '@/server/services/dataset-loader';

/** `SnapshotCache` em memória para os testes (sem Next). Conta quantas vezes o carregador rodou. */
export class InMemorySnapshotCache implements SnapshotCache {
  private cached: DatasetSnapshot | undefined;
  loads = 0;
  invalidations = 0;

  async get(load: () => Promise<DatasetSnapshot>): Promise<DatasetSnapshot> {
    if (this.cached) return this.cached;
    this.loads += 1;
    this.cached = await load(); // se lançar, nada é guardado (igual ao unstable_cache)
    return this.cached;
  }

  invalidate(): void {
    this.invalidations += 1;
    this.cached = undefined;
  }
}
