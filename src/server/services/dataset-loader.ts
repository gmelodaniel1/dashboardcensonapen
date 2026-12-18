import 'server-only';

import type { NapenDataset } from '@/domain/schemas/entities';
import type { DatasetIssue } from '@/domain/validate-dataset';
import {
  type INapenDataRepository,
  RepositoryError,
} from '@/server/repositories/INapenDataRepository';

import { buildIndex as defaultBuildIndex, type DatasetIndex } from '../engine/dataset-index';

/** Cópia do dataset lido da fonte, serializável em JSON (cabe no cache de dados do Next). */
export interface DatasetSnapshot {
  version: string;
  updatedAt: string;
  dataset: NapenDataset;
  issues: DatasetIssue[];
  /** D26: a fonte está indisponível e este é o último snapshot válido. */
  dataStale: boolean;
}

/**
 * Cache compartilhado do snapshot, atrás de uma interface pequena para os testes usarem uma
 * implementação em memória. A de produção (`next-snapshot-cache.ts`) usa `unstable_cache` com a
 * tag `napen-dataset` e expiração de segurança de 120 s. Quando `load` lança, nada é guardado.
 */
export interface SnapshotCache {
  get(load: () => Promise<DatasetSnapshot>): Promise<DatasetSnapshot>;
  invalidate(): void | Promise<void>;
}

export interface LoadedIndex {
  index: DatasetIndex;
  snapshot: DatasetSnapshot;
}

export interface DatasetLoader {
  getCachedSnapshot(): Promise<DatasetSnapshot>;
  loadIndex(): Promise<LoadedIndex>;
  /** Expira o snapshot em cache (webhook da planilha). A próxima leitura vai à fonte. */
  invalidate(): Promise<void>;
}

export interface DatasetLoaderDeps {
  repository: INapenDataRepository;
  cache: SnapshotCache;
  buildIndex?: (dataset: NapenDataset) => DatasetIndex;
  now?: () => Date;
  logError?: (message: string, error: unknown) => void;
  /** Com a fonte fora do ar e um snapshot anterior, quanto esperar antes de tentar de novo. */
  staleRetryMs?: number;
}

const DEFAULT_STALE_RETRY_MS = 10_000;

async function readSnapshot(repository: INapenDataRepository): Promise<DatasetSnapshot> {
  const { version, updatedAt } = await repository.getVersion();
  const [centers, professionals, affiliations, equipments, services, issues] = await Promise.all([
    repository.listCenters(),
    repository.listProfessionals(),
    repository.listAffiliations(),
    repository.listEquipments(),
    repository.listServices(),
    repository.getDataIssues(),
  ]);
  return {
    version,
    updatedAt,
    dataset: {
      centers: [...centers],
      professionals: [...professionals],
      affiliations: [...affiliations],
      equipments: [...equipments],
      services: [...services],
    },
    issues: [...issues],
    dataStale: false,
  };
}

/**
 * Carregador em duas camadas (SPEC §11.1, D26):
 * 1. snapshot no cache compartilhado (`SnapshotCache`);
 * 2. índice memorizado POR INSTÂNCIA, reconstruído só quando a versão muda.
 *
 * Fonte indisponível (`RepositoryError`): com um snapshot anterior válido, serve-o com
 * `dataStale: true`; sem snapshot anterior, propaga o erro (a API responde 503).
 */
export function createDatasetLoader(deps: DatasetLoaderDeps): DatasetLoader {
  const {
    repository,
    cache,
    buildIndex = defaultBuildIndex,
    now = () => new Date(),
    logError = (message, error) => console.error(message, error),
    staleRetryMs = DEFAULT_STALE_RETRY_MS,
  } = deps;

  let lastGood: DatasetSnapshot | undefined;
  let lastFailureAt: number | undefined;
  let memo: { version: string; index: DatasetIndex } | undefined;

  const stale = (snapshot: DatasetSnapshot): DatasetSnapshot => ({ ...snapshot, dataStale: true });

  async function getCachedSnapshot(): Promise<DatasetSnapshot> {
    const at = now().getTime();
    if (lastGood && lastFailureAt !== undefined && at - lastFailureAt < staleRetryMs) {
      return stale(lastGood); // fonte caiu há pouco: não a martela a cada requisição
    }
    try {
      const snapshot = await cache.get(() => readSnapshot(repository));
      lastGood = snapshot;
      lastFailureAt = undefined;
      return snapshot;
    } catch (error) {
      if (!(error instanceof RepositoryError)) throw error;
      logError('Fonte de dados indisponível', error);
      if (!lastGood) throw error;
      lastFailureAt = at;
      return stale(lastGood);
    }
  }

  async function loadIndex(): Promise<LoadedIndex> {
    const snapshot = await getCachedSnapshot();
    if (memo?.version !== snapshot.version) {
      memo = { version: snapshot.version, index: buildIndex(snapshot.dataset) };
    }
    return { index: memo.index, snapshot };
  }

  async function invalidate(): Promise<void> {
    lastFailureAt = undefined; // permite tentar a fonte já na próxima chamada
    await cache.invalidate();
  }

  return { getCachedSnapshot, loadIndex, invalidate };
}
