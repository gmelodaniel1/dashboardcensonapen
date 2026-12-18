import { describe, expect, it } from 'vitest';

import { InMemorySnapshotCache } from '../../../test/fakes/InMemorySnapshotCache';
import { SwitchableRepository } from '../../../test/fakes/SwitchableRepository';
import { miniDataset } from '../../../test/fixtures/mini-dataset';
import { DatasetVersionDTO } from '@/domain/schemas/dtos';

import { createDatasetLoader } from './dataset-loader';
import { createFreshnessService } from './freshness.service';

function setup() {
  const repo = new SwitchableRepository(miniDataset);
  const cache = new InMemorySnapshotCache();
  const loader = createDatasetLoader({ repository: repo, cache, logError: () => {} });
  let at = 1_000_000;
  const clock = { advance: (ms: number) => (at += ms) };
  const service = createFreshnessService({
    getSnapshot: loader.getCachedSnapshot,
    invalidate: loader.invalidate,
    now: () => new Date(at),
  });
  return { repo, cache, loader, service, clock };
}

describe('freshness.service · getVersion', () => {
  it('devolve um DatasetVersionDTO válido lido do snapshot em cache (barato)', async () => {
    const { service, cache, repo } = setup();
    const first = await service.getVersion();
    await service.getVersion();
    await service.getVersion();

    expect(DatasetVersionDTO.safeParse(first).success).toBe(true);
    expect(first.dataStale).toBe(false);
    expect(cache.loads).toBe(1);
    expect(repo.versionReads).toBe(1);
  });

  it('mostra dataStale = true quando a fonte caiu e há snapshot antigo', async () => {
    const { service, repo, cache } = setup();
    await service.getVersion();
    cache.invalidate();
    repo.failing = true;
    expect((await service.getVersion()).dataStale).toBe(true);
  });
});

describe('freshness.service · handleSheetUpdated (G13)', () => {
  it('revalida e a próxima leitura traz o dado novo', async () => {
    const { service, repo } = setup();
    const before = await service.getVersion();
    const edited = structuredClone(miniDataset);
    edited.centers = edited.centers.map((c, i) => (i === 0 ? { ...c, name: 'Nome editado' } : c));
    repo.setDataset(edited);

    expect(await service.handleSheetUpdated()).toEqual({ revalidated: true });
    expect((await service.getVersion()).version).not.toBe(before.version);
  });

  it('duas chamadas em 1 s → 1 revalidação; passados 5 s, outra', async () => {
    const { service, cache, clock } = setup();
    expect(await service.handleSheetUpdated()).toEqual({ revalidated: true });
    clock.advance(1000);
    expect(await service.handleSheetUpdated()).toEqual({ revalidated: false });
    expect(cache.invalidations).toBe(1);

    clock.advance(5000);
    expect(await service.handleSheetUpdated()).toEqual({ revalidated: true });
    expect(cache.invalidations).toBe(2);
  });

  it('chamadas simultâneas também contam como uma só', async () => {
    const { service, cache } = setup();
    const results = await Promise.all([
      service.handleSheetUpdated(),
      service.handleSheetUpdated(),
      service.handleSheetUpdated(),
    ]);
    expect(results.filter((r) => r.revalidated)).toHaveLength(1);
    expect(cache.invalidations).toBe(1);
  });

  it('um aviso barrado pelo limite não se perde: a próxima consulta de versão o aplica', async () => {
    const { service, cache, repo, clock } = setup();
    const before = await service.getVersion();
    await service.handleSheetUpdated(); // t0: revalida
    const edited = structuredClone(miniDataset);
    edited.centers = edited.centers.map((c, i) => (i === 0 ? { ...c, name: 'Editado depois' } : c));
    repo.setDataset(edited);

    clock.advance(2000);
    expect(await service.handleSheetUpdated()).toEqual({ revalidated: false }); // barrado
    // ainda dentro da janela: a consulta não revalida
    expect(cache.invalidations).toBe(1);

    clock.advance(4000); // fora da janela de 5 s desde a última revalidação
    const version = await service.getVersion(); // aplica o aviso pendente
    expect(cache.invalidations).toBe(2);
    expect(version.version).not.toBe(before.version); // já enxerga a edição barrada
  });

  it('sem aviso pendente, consultar a versão nunca revalida', async () => {
    const { service, cache, clock } = setup();
    await service.getVersion();
    clock.advance(60_000);
    await service.getVersion();
    expect(cache.invalidations).toBe(0);
  });
});
