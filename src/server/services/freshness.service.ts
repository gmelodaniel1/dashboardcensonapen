import 'server-only';

import type { DatasetVersionDTO } from '@/domain/schemas/dtos';

import type { DatasetSnapshot } from './dataset-loader';

/** Janela mínima entre duas revalidações disparadas pelo webhook (SPEC §11.1A). */
export const WEBHOOK_MIN_INTERVAL_MS = 5000;

export interface FreshnessService {
  /** Versão do snapshot em cache (barato): é o que os navegadores consultam a cada 30 s. */
  getVersion(): Promise<DatasetVersionDTO>;
  /** Webhook da planilha: expira o cache, no máximo 1× a cada 5 s por instância. */
  handleSheetUpdated(): Promise<{ revalidated: boolean }>;
}

export interface FreshnessDeps {
  getSnapshot: () => Promise<DatasetSnapshot>;
  invalidate: () => Promise<void>;
  now?: () => Date;
  minIntervalMs?: number;
}

export function createFreshnessService({
  getSnapshot,
  invalidate,
  now = () => new Date(),
  minIntervalMs = WEBHOOK_MIN_INTERVAL_MS,
}: FreshnessDeps): FreshnessService {
  let lastRevalidatedAt: number | undefined;
  /** Aviso barrado pelo limite: aplicado na próxima consulta de versão, passada a janela. */
  let pending = false;

  const windowOpen = (at: number): boolean =>
    lastRevalidatedAt === undefined || at - lastRevalidatedAt >= minIntervalMs;

  async function revalidate(at: number): Promise<void> {
    // Marca ANTES de aguardar: chamadas simultâneas já enxergam a janela fechada.
    lastRevalidatedAt = at;
    pending = false;
    await invalidate();
  }

  return {
    async getVersion() {
      const at = now().getTime();
      if (pending && windowOpen(at)) await revalidate(at);
      const snapshot = await getSnapshot();
      return {
        version: snapshot.version,
        updatedAt: snapshot.updatedAt,
        dataStale: snapshot.dataStale,
      };
    },

    async handleSheetUpdated() {
      const at = now().getTime();
      if (!windowOpen(at)) {
        // Uma edição logo após outra não pode se perder: fica pendente para a próxima consulta.
        pending = true;
        return { revalidated: false };
      }
      await revalidate(at);
      return { revalidated: true };
    },
  };
}
