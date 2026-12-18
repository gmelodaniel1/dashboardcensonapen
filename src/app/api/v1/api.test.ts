import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InMemorySnapshotCache } from '../../../../test/fakes/InMemorySnapshotCache';
import { SwitchableRepository } from '../../../../test/fakes/SwitchableRepository';
import { miniDataset } from '../../../../test/fixtures/mini-dataset';
import {
  CenterDetailDTO,
  CenterSummaryDTO,
  DashboardViewDTO,
  EquipmentRowDTO,
  Paginated,
  ProfessionalRowDTO,
  TaxonomyDTO,
} from '@/domain/schemas/dtos';
import { createCenterService } from '@/server/services/center.service';
import { createDashboardService } from '@/server/services/dashboard.service';
import { createDatasetLoader } from '@/server/services/dataset-loader';
import { createDirectoryService } from '@/server/services/directory.service';
import { createExportService } from '@/server/services/export.service';

// O container é substituído por serviços sobre o mini-dataset (sem Next, sem rede).
const state = vi.hoisted(() => ({ services: undefined as unknown }));
vi.mock('@/server/container', () => ({ getServices: () => state.services }));

import { GET as getCenterById } from './centers/[id]/route';
import { GET as getCenters } from './centers/route';
import { GET as getDashboard } from './dashboard/route';
import { GET as getEquipments } from './equipments/route';
import { GET as getExport } from './export/route';
import { GET as getProfessionals } from './professionals/route';
import { GET as getTaxonomy } from './taxonomy/route';

let repo: SwitchableRepository;

beforeEach(() => {
  repo = new SwitchableRepository(miniDataset);
  const loader = createDatasetLoader({
    repository: repo,
    cache: new InMemorySnapshotCache(),
    logError: () => {},
  });
  const deps = { loadIndex: loader.loadIndex, now: () => new Date('2026-11-12T15:30:00Z') };
  state.services = {
    dashboard: createDashboardService(deps),
    directory: createDirectoryService(deps),
    center: createCenterService(deps),
    export: createExportService(deps),
  };
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const url = (path: string) => `http://localhost/api/v1${path}`;
const req = (path: string, headers?: HeadersInit) => new Request(url(path), { headers });
const body = async (res: Response) => (await res.json()) as Record<string, unknown>;

describe('GET /dashboard', () => {
  it('states=PE,XX → 200, schema válido, appliedFilters.states=[PE] (filtro inválido não gera erro)', async () => {
    const res = await getDashboard(req('/dashboard?states=PE,XX'));
    expect(res.status).toBe(200);
    const data = DashboardViewDTO.parse(await res.json());
    expect(data.meta.appliedFilters.states).toEqual(['PE']);
    expect(data.kpis.centers.total).toBe(2);
  });

  it('sem filtros → todos os centros; Content-Type JSON e Cache-Control: no-store', async () => {
    const res = await getDashboard(req('/dashboard'));
    expect(res.headers.get('content-type')).toContain('application/json');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(DashboardViewDTO.parse(await res.json()).kpis.centers.total).toBe(9);
  });

  it('valores totalmente inválidos viram "sem filtro", nunca 400', async () => {
    const res = await getDashboard(req('/dashboard?states=XX&types=lixo&verified=abc&page=-9'));
    expect(res.status).toBe(200);
  });
});

describe('GET /centers', () => {
  it('page=2&pageSize=3 → page 2 e no máximo 3 itens', async () => {
    const res = await getCenters(req('/centers?page=2&pageSize=3'));
    expect(res.status).toBe(200);
    const data = Paginated(CenterSummaryDTO).parse(await res.json());
    expect(data.page).toBe(2);
    expect(data.items.length).toBeLessThanOrEqual(3);
    expect(data.total).toBe(9);
  });

  it('aceita filtros e sort; sort inválido usa o padrão', async () => {
    const res = await getCenters(req('/centers?states=SP&sort=lixo'));
    const data = Paginated(CenterSummaryDTO).parse(await res.json());
    expect(data.items.map((c) => c.stateCode)).toEqual(['SP', 'SP']);
  });

  it('pageSize=500 é limitado a 100; Cache-Control: no-store', async () => {
    const res = await getCenters(req('/centers?pageSize=500'));
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(Paginated(CenterSummaryDTO).parse(await res.json()).pageSize).toBe(100);
  });
});

describe('GET /centers/[id]', () => {
  const call = (id: string) =>
    getCenterById(req(`/centers/${id}`), { params: Promise.resolve({ id }) });

  it('centro existente → 200 com o detalhe', async () => {
    const res = await call('c1');
    expect(res.status).toBe(200);
    expect(CenterDetailDTO.parse(await res.json()).id).toBe('c1');
  });

  it('inexistente → 404 NOT_FOUND no formato de erro', async () => {
    const res = await call('nao-existe');
    expect(res.status).toBe(404);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await body(res)).toEqual({
      error: { code: 'NOT_FOUND', message: expect.any(String) },
    });
  });
});

describe('GET /professionals e /equipments', () => {
  it('professionals?q=silva → só os Silvas', async () => {
    const res = await getProfessionals(req('/professionals?q=silva'));
    const data = Paginated(ProfessionalRowDTO).parse(await res.json());
    expect(data.items.map((p) => p.id).sort()).toEqual(['p2', 'p3']);
  });

  it('equipments?modalities=rTMS → só rTMS', async () => {
    const res = await getEquipments(req('/equipments?modalities=rTMS'));
    const data = Paginated(EquipmentRowDTO).parse(await res.json());
    expect(data.items.length).toBeGreaterThan(0);
    expect(data.items.every((e) => e.modalities.includes('rTMS'))).toBe(true);
  });
});

describe('GET /taxonomy', () => {
  it('200 com rótulos e condições', async () => {
    const res = await getTaxonomy(req('/taxonomy'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const data = TaxonomyDTO.parse(await res.json());
    expect(data.ufs).toHaveLength(27);
    expect(data.conditionGroups.length).toBe(6);
  });
});

describe('GET /export (restrito via NAPEN_ADMIN_TOKEN)', () => {
  const ADMIN_TOKEN = 'token-export-teste';
  const authHeaders = { Authorization: `Bearer ${ADMIN_TOKEN}` };

  it('sem NAPEN_ADMIN_TOKEN configurado → 404; sem autorização → 401', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', '');
    expect((await getExport(req('/export?tab=centers&format=csv'))).status).toBe(404);

    vi.stubEnv('NAPEN_ADMIN_TOKEN', ADMIN_TOKEN);
    expect((await getExport(req('/export?tab=centers&format=csv'))).status).toBe(401);
    expect(
      (await getExport(req('/export?tab=centers&format=csv', { Authorization: 'Bearer errado' })))
        .status,
    ).toBe(401);
  });

  it('tab=centers&format=csv com token admin → 200, CSV e Content-Disposition: attachment', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', ADMIN_TOKEN);
    const res = await getExport(req('/export?tab=centers&format=csv', authHeaders));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('content-disposition')).toBe(
      'attachment; filename="napen-centers-2026-11-12.csv"',
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
    // `res.text()` descarta o BOM ao decodificar; os bytes brutos mostram o que o Excel recebe.
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)).toContain('﻿ID;Nome;');
  });

  it('exporta com os filtros e em JSON com token admin', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', ADMIN_TOKEN);
    const res = await getExport(
      req('/export?tab=professionals&format=json&q=silva', authHeaders),
    );
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    const envelope = (await res.json()) as { total: number; filters: { q: string } };
    expect(envelope.total).toBe(2);
    expect(envelope.filters.q).toBe('silva');
  });

  it('sem tab/format usa os padrões (centers, csv)', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', ADMIN_TOKEN);
    const res = await getExport(req('/export', authHeaders));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-disposition')).toContain('napen-centers-');
  });

  it('format=xml → 400 BAD_REQUEST', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', ADMIN_TOKEN);
    const res = await getExport(req('/export?tab=centers&format=xml', authHeaders));
    expect(res.status).toBe(400);
    expect((await body(res)).error).toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('tab inválida → 400 BAD_REQUEST', async () => {
    vi.stubEnv('NAPEN_ADMIN_TOKEN', ADMIN_TOKEN);
    const res = await getExport(req('/export?tab=usuarios&format=csv', authHeaders));
    expect(res.status).toBe(400);
    expect((await body(res)).error).toMatchObject({ code: 'BAD_REQUEST' });
  });
});

describe('tratamento de erros', () => {
  it('RepositoryError → 503 UNAVAILABLE', async () => {
    repo.failing = true;
    const res = await getDashboard(req('/dashboard'));
    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect((await body(res)).error).toMatchObject({ code: 'UNAVAILABLE' });
  });

  it('erro genérico → 500 INTERNAL, sem vazar a mensagem, e o erro é logado', async () => {
    vi.spyOn(repo, 'listCenters').mockRejectedValue(new Error('senha-do-banco-vazada'));
    const res = await getCenters(req('/centers?states=PE'));
    expect(res.status).toBe(500);
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain('senha-do-banco-vazada');
    expect(JSON.parse(text)).toEqual({ error: { code: 'INTERNAL', message: expect.any(String) } });
    expect(console.error).toHaveBeenCalled();
  });

  it('o 404 do detalhe e o 503 também usam o formato { error: { code, message } }', async () => {
    repo.failing = true;
    const res = await getCenterById(req('/centers/c1'), { params: Promise.resolve({ id: 'c1' }) });
    expect(res.status).toBe(503);
    expect(Object.keys(await body(res))).toEqual(['error']);
  });
});
