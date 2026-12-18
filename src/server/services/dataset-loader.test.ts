import { describe, expect, it, vi } from 'vitest';

import { InMemorySnapshotCache } from '../../../test/fakes/InMemorySnapshotCache';
import { SwitchableRepository } from '../../../test/fakes/SwitchableRepository';
import { miniDataset } from '../../../test/fixtures/mini-dataset';
import { RepositoryError } from '@/server/repositories/INapenDataRepository';

import { buildIndex } from '../engine/dataset-index';
import { createDatasetLoader } from './dataset-loader';

function setup(opts: { retryMs?: number } = {}) {
  const repo = new SwitchableRepository(miniDataset);
  const cache = new InMemorySnapshotCache();
  const buildSpy = vi.fn(buildIndex);
  const logError = vi.fn();
  let clock = 1_000_000;
  const loader = createDatasetLoader({
    repository: repo,
    cache,
    buildIndex: buildSpy,
    logError,
    now: () => new Date(clock),
    ...(opts.retryMs !== undefined ? { staleRetryMs: opts.retryMs } : {}),
  });
  return { repo, cache, buildSpy, logError, loader, advance: (ms: number) => (clock += ms) };
}

/** Dataset diferente do mini (muda a versão): um equipamento a mais. */
const changedDataset = () => {
  const ds = structuredClone(miniDataset);
  const first = ds.equipments[0];
  if (first) ds.equipments[0] = { ...first, quantity: first.quantity + 10 };
  return ds;
};

describe('dataset-loader: snapshot em cache', () => {
  it('duas chamadas seguidas leem o repositório UMA vez', async () => {
    const { loader, repo, cache } = setup();
    await loader.getCachedSnapshot();
    await loader.getCachedSnapshot();
    expect(cache.loads).toBe(1);
    expect(repo.versionReads).toBe(1);
  });

  it('o snapshot traz versão, data, dataset, issues e dataStale=false', async () => {
    const { loader } = setup();
    const snap = await loader.getCachedSnapshot();
    expect(snap.version).toMatch(/^[0-9a-f]{8}$/);
    expect(Number.isNaN(Date.parse(snap.updatedAt))).toBe(false);
    expect(snap.dataset.centers).toHaveLength(miniDataset.centers.length);
    expect(snap.issues).toEqual([]);
    expect(snap.dataStale).toBe(false);
  });

  it('o snapshot é serializável em JSON (exigência do cache de dados do Next)', async () => {
    const { loader } = setup();
    const snap = await loader.getCachedSnapshot();
    expect(JSON.parse(JSON.stringify(snap))).toEqual(snap);
  });

  it('invalidar a tag faz a próxima chamada ler de novo', async () => {
    const { loader, cache } = setup();
    await loader.getCachedSnapshot();
    await loader.invalidate();
    await loader.getCachedSnapshot();
    expect(cache.invalidations).toBe(1);
    expect(cache.loads).toBe(2);
  });
});

describe('dataset-loader: índice memorizado por versão', () => {
  it('mesma versão → o índice NÃO é reconstruído', async () => {
    const { loader, buildSpy } = setup();
    const a = await loader.loadIndex();
    const b = await loader.loadIndex();
    expect(buildSpy).toHaveBeenCalledTimes(1);
    expect(b.index).toBe(a.index);
  });

  it('mesma versão após invalidar e reler → ainda reaproveita o índice', async () => {
    const { loader, buildSpy } = setup();
    await loader.loadIndex();
    await loader.invalidate();
    await loader.loadIndex();
    expect(buildSpy).toHaveBeenCalledTimes(1);
  });

  it('versão nova → reconstrói e substitui o índice', async () => {
    const { loader, repo, buildSpy } = setup();
    const before = await loader.loadIndex();
    repo.setDataset(changedDataset());
    await loader.invalidate();
    const after = await loader.loadIndex();
    expect(buildSpy).toHaveBeenCalledTimes(2);
    expect(after.index).not.toBe(before.index);
    expect(after.snapshot.version).not.toBe(before.snapshot.version);
  });
});

describe('dataset-loader: fonte indisponível (G10/G11, D26)', () => {
  it('G10: falha SEM snapshot anterior → propaga RepositoryError', async () => {
    const { loader, repo } = setup();
    repo.failing = true;
    await expect(loader.getCachedSnapshot()).rejects.toBeInstanceOf(RepositoryError);
    await expect(loader.loadIndex()).rejects.toBeInstanceOf(RepositoryError);
  });

  it('G11: falha COM snapshot anterior → serve o antigo com dataStale=true e registra o erro', async () => {
    const { loader, repo, logError } = setup();
    const good = await loader.getCachedSnapshot();
    await loader.invalidate();
    repo.failing = true;

    const stale = await loader.getCachedSnapshot();
    expect(stale.dataStale).toBe(true);
    expect(stale.version).toBe(good.version);
    expect(stale.dataset).toEqual(good.dataset);
    expect(logError).toHaveBeenCalledTimes(1);

    const indexed = await loader.loadIndex();
    expect(indexed.snapshot.dataStale).toBe(true);
  });

  it('enquanto a fonte falha, não a martela a cada chamada (espera staleRetryMs)', async () => {
    const { loader, repo, advance } = setup({ retryMs: 10_000 });
    await loader.getCachedSnapshot();
    await loader.invalidate();
    repo.failing = true;
    await loader.getCachedSnapshot();
    const readsAfterFirstFailure = repo.versionReads;
    await loader.getCachedSnapshot();
    await loader.getCachedSnapshot();
    expect(repo.versionReads).toBe(readsAfterFirstFailure); // nenhuma leitura nova

    advance(10_001);
    await loader.getCachedSnapshot();
    expect(repo.versionReads).toBe(readsAfterFirstFailure + 1); // tentou de novo
  });

  it('quando a fonte volta, dataStale volta a false', async () => {
    const { loader, repo, advance } = setup({ retryMs: 1000 });
    await loader.getCachedSnapshot();
    await loader.invalidate();
    repo.failing = true;
    expect((await loader.getCachedSnapshot()).dataStale).toBe(true);
    repo.failing = false;
    advance(2000);
    expect((await loader.getCachedSnapshot()).dataStale).toBe(false);
  });

  it('erros que não são RepositoryError não são engolidos', async () => {
    const repo = new SwitchableRepository(miniDataset);
    vi.spyOn(repo, 'listCenters').mockRejectedValue(new TypeError('bug'));
    const loader = createDatasetLoader({ repository: repo, cache: new InMemorySnapshotCache() });
    await expect(loader.getCachedSnapshot()).rejects.toBeInstanceOf(TypeError);
  });
});
