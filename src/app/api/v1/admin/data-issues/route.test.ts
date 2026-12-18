import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InMemorySnapshotCache } from '../../../../../../test/fakes/InMemorySnapshotCache';
import { FakeSheetSource } from '../../../../../../test/fakes/FakeSheetSource';
import { validTabs, withCell } from '../../../../../../test/fixtures/sheet-rows';
import { resolveMunicipio } from '@/server/reference/municipios';
import { SpreadsheetNapenRepository } from '@/server/repositories/spreadsheet/SpreadsheetNapenRepository';
import { createAdminService } from '@/server/services/admin.service';
import { createDatasetLoader } from '@/server/services/dataset-loader';

const state = vi.hoisted(() => ({ services: undefined as unknown }));
vi.mock('@/server/container', () => ({ getServices: () => state.services }));

import { GET } from './route';

const TOKEN = 'token-administrativo-de-teste';
const call = (headers: HeadersInit = {}) =>
  GET(new Request('http://localhost/api/v1/admin/data-issues', { headers }));

beforeEach(() => {
  // Planilha com um problema: UF inválida na linha 3 de Centros.
  const source = new FakeSheetSource(withCell(validTabs(), 'Centros', 3, 'uf', 'XX'));
  const loader = createDatasetLoader({
    repository: new SpreadsheetNapenRepository(source, resolveMunicipio),
    cache: new InMemorySnapshotCache(),
    logError: () => {},
  });
  state.services = { admin: createAdminService({ getSnapshot: loader.getCachedSnapshot }) };
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('GET /api/v1/admin/data-issues (G14)', () => {
  it('sem NAPEN_ADMIN_TOKEN configurado → 404, mesmo com um token na requisição', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', '');
    expect((await call()).status).toBe(404);
    expect((await call({ Authorization: `Bearer ${TOKEN}` })).status).toBe(404);
  });

  it('token errado ou ausente → 401, sem revelar o relatório', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', TOKEN);
    const attempts: HeadersInit[] = [
      {},
      { Authorization: 'Bearer errado' },
      { Authorization: TOKEN }, // sem o "Bearer"
      { Authorization: 'Basic abc' },
    ];
    for (const headers of attempts) {
      const response = await call(headers);
      expect(response.status).toBe(401);
      expect(JSON.stringify(await response.json())).not.toContain('INVALID_CELL');
    }
  });

  it('token certo → 200 com as issues (aba, linha e coluna) e Cache-Control: no-store', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', TOKEN);
    const response = await call({ Authorization: `Bearer ${TOKEN}` });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');

    const body = (await response.json()) as {
      version: string;
      dataStale: boolean;
      total: number;
      issues: { code: string; sheet?: string; sheetRow?: number; column?: string }[];
    };
    expect(body.version).toBe('r1');
    expect(body.dataStale).toBe(false);
    expect(body.total).toBe(body.issues.length);
    expect(body.issues).toContainEqual(
      expect.objectContaining({
        code: 'INVALID_CELL',
        sheet: 'Centros',
        sheetRow: 3,
        column: 'uf',
      }),
    );
  });

  it('aceita "bearer" em minúsculas', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', TOKEN);
    expect((await call({ Authorization: `bearer ${TOKEN}` })).status).toBe(200);
  });
});
