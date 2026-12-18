import { beforeEach, describe, expect, it, vi } from 'vitest';

// `unstable_cache` e `revalidateTag` só funcionam dentro do runtime do Next: aqui são trocados por
// espiões, para conferir COMO o cache de produção é configurado (tag, expiração, invalidação).
const next = vi.hoisted(() => ({
  unstableCache: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock('next/cache', () => ({
  unstable_cache: next.unstableCache,
  revalidateTag: next.revalidateTag,
}));

import {
  createNextSnapshotCache,
  DATASET_TAG,
  SNAPSHOT_REVALIDATE_SECONDS,
} from './next-snapshot-cache';
import type { DatasetSnapshot } from './dataset-loader';

const snapshot: DatasetSnapshot = {
  version: 'v1',
  updatedAt: '2026-11-12T00:00:00Z',
  dataset: { centers: [], professionals: [], affiliations: [], equipments: [], services: [] },
  issues: [],
  dataStale: false,
};

beforeEach(() => {
  next.unstableCache.mockReset();
  next.revalidateTag.mockReset();
});

describe('createNextSnapshotCache', () => {
  it('usa a tag napen-dataset e a expiração de segurança de 120 s', async () => {
    const cached = vi.fn(() => Promise.resolve(snapshot));
    next.unstableCache.mockReturnValue(cached);
    const load = vi.fn(() => Promise.resolve(snapshot));

    const result = await createNextSnapshotCache().get(load);

    expect(result).toBe(snapshot);
    expect(next.unstableCache).toHaveBeenCalledWith(load, ['napen-dataset-snapshot'], {
      tags: ['napen-dataset'],
      revalidate: 120,
    });
    expect(DATASET_TAG).toBe('napen-dataset');
    expect(SNAPSHOT_REVALIDATE_SECONDS).toBe(120);
    expect(cached).toHaveBeenCalledTimes(1);
  });

  it('invalidate expira a tag imediatamente ({ expire: 0 })', () => {
    createNextSnapshotCache().invalidate();
    expect(next.revalidateTag).toHaveBeenCalledWith('napen-dataset', { expire: 0 });
  });
});
