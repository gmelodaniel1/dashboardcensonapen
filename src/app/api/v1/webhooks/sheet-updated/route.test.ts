import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InMemorySnapshotCache } from '../../../../../../test/fakes/InMemorySnapshotCache';
import { SwitchableRepository } from '../../../../../../test/fakes/SwitchableRepository';
import { miniDataset } from '../../../../../../test/fixtures/mini-dataset';
import { createDatasetLoader } from '@/server/services/dataset-loader';
import { createFreshnessService } from '@/server/services/freshness.service';

const state = vi.hoisted(() => ({ services: undefined as unknown }));
vi.mock('@/server/container', () => ({ getServices: () => state.services }));

import { GET as getVersion } from '../../version/route';
import { POST } from './route';

const SECRET = 's'.repeat(40);
let cache: InMemorySnapshotCache;

const post = (headers: HeadersInit = {}, body?: string) =>
  POST(
    new Request('http://localhost/api/v1/webhooks/sheet-updated', {
      method: 'POST',
      headers,
      ...(body === undefined ? {} : { body }),
    }),
  );

beforeEach(() => {
  cache = new InMemorySnapshotCache();
  const loader = createDatasetLoader({
    repository: new SwitchableRepository(miniDataset),
    cache,
    logError: () => {},
  });
  state.services = {
    freshness: createFreshnessService({
      getSnapshot: loader.getCachedSnapshot,
      invalidate: loader.invalidate,
    }),
  };
  vi.stubEnv('NAPEN_WEBHOOK_SECRET', SECRET);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('POST /api/v1/webhooks/sheet-updated', () => {
  it('G12 · sem o header ou com segredo errado → 401, sem revalidar', async () => {
    const attempts: HeadersInit[] = [
      {},
      { 'x-napen-webhook-secret': 'errado' },
      { 'x-napen-webhook-secret': '' },
      { Authorization: `Bearer ${SECRET}` }, // o segredo no header errado não vale
    ];
    for (const headers of attempts) {
      const response = await post(headers);
      expect(response.status).toBe(401);
      expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
        'UNAUTHORIZED',
      );
    }
    expect(cache.invalidations).toBe(0);
  });

  it('G12 · servidor sem NAPEN_WEBHOOK_SECRET nunca aceita (nem com header vazio)', async () => {
    vi.stubEnv('NAPEN_WEBHOOK_SECRET', '');
    expect((await post({ 'x-napen-webhook-secret': '' })).status).toBe(401);
    expect((await post({ 'x-napen-webhook-secret': 'qualquer' })).status).toBe(401);
    expect(cache.invalidations).toBe(0);
  });

  it('segredo certo → 200 { revalidated: true } e Cache-Control: no-store', async () => {
    const response = await post({ 'x-napen-webhook-secret': SECRET });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ revalidated: true });
    expect(cache.invalidations).toBe(1);
  });

  it('G13 · o mesmo aviso 2× em 1 s → 1 revalidação', async () => {
    const headers = { 'x-napen-webhook-secret': SECRET };
    expect(await (await post(headers)).json()).toEqual({ revalidated: true });
    expect(await (await post(headers)).json()).toEqual({ revalidated: false });
    expect(cache.invalidations).toBe(1);
  });

  it('não lê o corpo: um corpo qualquer (ou gigante) não muda nada', async () => {
    const response = await post({ 'x-napen-webhook-secret': SECRET }, 'x'.repeat(100_000));
    expect(response.status).toBe(200);
  });
});

describe('GET /api/v1/version', () => {
  it('devolve a versão do snapshot, sem cache HTTP', async () => {
    const response = await getVersion(new Request('http://localhost/api/v1/version'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = (await response.json()) as { version: string; dataStale: boolean };
    expect(body.version.length).toBeGreaterThan(0);
    expect(body.dataStale).toBe(false);
  });
});
