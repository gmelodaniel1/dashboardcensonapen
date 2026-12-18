import 'server-only';

import { revalidateTag, unstable_cache } from 'next/cache';

import type { DatasetSnapshot, SnapshotCache } from './dataset-loader';

export const DATASET_TAG = 'napen-dataset';
/** Expiração de segurança (SPEC D26): cobre o caso de o webhook da planilha não chegar. */
export const SNAPSHOT_REVALIDATE_SECONDS = 120;

/**
 * Cache de produção: cache de dados do Next com a tag `napen-dataset` (compartilhado entre
 * instâncias). Escolha do spike do T20: `unstable_cache` em vez de `'use cache'`, porque este
 * exige ligar `cacheComponents` (muda a renderização de todas as páginas). Ver SPEC §11.1.
 */
export function createNextSnapshotCache(): SnapshotCache {
  return {
    get: (load) =>
      unstable_cache(load, ['napen-dataset-snapshot'], {
        tags: [DATASET_TAG],
        revalidate: SNAPSHOT_REVALIDATE_SECONDS,
      })() as Promise<DatasetSnapshot>,
    // `{ expire: 0 }`: expira imediatamente (o webhook quer o dado novo na próxima leitura).
    invalidate: () => {
      revalidateTag(DATASET_TAG, { expire: 0 });
    },
  };
}
