import { describe, expect, it } from 'vitest';

import { InMemorySnapshotCache } from '../../../test/fakes/InMemorySnapshotCache';
import { SwitchableRepository } from '../../../test/fakes/SwitchableRepository';
import { miniDataset } from '../../../test/fixtures/mini-dataset';
import {
  CenterDetailDTO,
  CenterSummaryDTO,
  DashboardViewDTO,
  ExportEnvelopeDTO,
  Paginated,
  ProfessionalRowDTO,
} from '@/domain/schemas/dtos';
import { RepositoryError } from '@/server/repositories/INapenDataRepository';

import { buildIndex } from '../engine/dataset-index';
import { computeKpis } from '../engine/kpis';
import { computeScope } from '../engine/scope';
import { createCenterService } from './center.service';
import { createDashboardService } from './dashboard.service';
import { createDatasetLoader } from './dataset-loader';
import { createDirectoryService } from './directory.service';
import { createExportService } from './export.service';

const NOW = new Date('2026-11-12T15:30:00Z');

function setup() {
  const repo = new SwitchableRepository(miniDataset);
  const loader = createDatasetLoader({
    repository: repo,
    cache: new InMemorySnapshotCache(),
    logError: () => {},
  });
  const deps = { loadIndex: loader.loadIndex, now: () => NOW };
  return {
    repo,
    loader,
    dashboard: createDashboardService(deps),
    directory: createDirectoryService(deps),
    center: createCenterService(deps),
    exporter: createExportService(deps),
  };
}

const index = buildIndex(miniDataset);
const page = { page: 1, pageSize: 20 };

describe('DashboardService', () => {
  it('getDashboard({}) → DTO válido, 0 filtros ativos e KPIs iguais ao motor', async () => {
    const { dashboard } = setup();
    const view = await dashboard.getDashboard({});
    expect(DashboardViewDTO.safeParse(view).success).toBe(true);
    expect(view.meta.activeFilterCount).toBe(0);
    expect(view.kpis).toEqual(computeKpis(index, computeScope(index, {})));
  });

  it('getDashboard({ states: [PE] }) → meta.appliedFilters reflete o filtro', async () => {
    const { dashboard } = setup();
    const view = await dashboard.getDashboard({ states: ['PE'] });
    expect(view.meta.appliedFilters).toEqual({ states: ['PE'] });
    expect(view.meta.activeFilterCount).toBe(1);
    expect(view.map.focus?.uf).toBe('PE');
  });

  it('meta.scopeCounts é igual a |C*|, |P*| e |E*| do computeScope', async () => {
    const { dashboard } = setup();
    const filters = { states: ['SP' as const], q: 'silva' };
    const scope = computeScope(index, filters);
    const view = await dashboard.getDashboard(filters);
    expect(view.meta.scopeCounts).toEqual({
      centers: scope.centerIds.length,
      professionals: scope.professionalIds.length,
      equipments: scope.equipmentIds.length,
    });
  });

  it('meta traz geração, versão e atualização do dataset', async () => {
    const { dashboard } = setup();
    const { meta } = await dashboard.getDashboard({});
    expect(meta.generatedAt).toBe('2026-11-12T15:30:00.000Z');
    expect(meta.datasetVersion).toMatch(/^[0-9a-f]{8}$/);
    expect(meta.dataStale).toBe(false);
  });

  it('G11: com a fonte fora do ar e snapshot anterior, meta.dataStale é true', async () => {
    const { dashboard, repo, loader } = setup();
    await dashboard.getDashboard({});
    await loader.invalidate();
    repo.failing = true;
    const view = await dashboard.getDashboard({});
    expect(view.meta.dataStale).toBe(true);
    expect(view.kpis.centers.total).toBe(9); // continua servindo dados
  });

  it('G10: fonte fora do ar SEM snapshot anterior → RepositoryError', async () => {
    const { dashboard, repo } = setup();
    repo.failing = true;
    await expect(dashboard.getDashboard({})).rejects.toBeInstanceOf(RepositoryError);
  });
});

describe('DirectoryService', () => {
  it('listCenters: paginado, ordenado por nome, com DTOs válidos', async () => {
    const { directory } = setup();
    const result = await directory.listCenters({}, { page: 1, pageSize: 4 });
    expect(Paginated(CenterSummaryDTO).safeParse(result).success).toBe(true);
    expect(result).toMatchObject({ page: 1, pageSize: 4, total: 9, totalPages: 3 });
    expect(result.items).toHaveLength(4);
    const names = result.items.map((c) => c.name);
    expect(names).toEqual(
      [...names].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })),
    );
  });

  it('listCenters respeita sort e filtros; sort inválido cai no padrão', async () => {
    const { directory } = setup();
    const byEquipment = await directory.listCenters(
      { states: ['PE'] },
      { ...page, sort: 'equipment:desc' },
    );
    expect(byEquipment.items.map((c) => c.id)).toEqual(['c1', 'c9']);
    const fallback = await directory.listCenters({ states: ['PE'] }, { ...page, sort: 'lixo' });
    expect(fallback.items.map((c) => c.name)).toEqual([
      'Clínica Esperança',
      'Laboratório de Neuromodulação e Reabilitação',
    ]);
  });

  it('listProfessionals com q="silva" → só os Silvas, paginado', async () => {
    const { directory } = setup();
    const result = await directory.listProfessionals({ q: 'silva' }, page);
    expect(Paginated(ProfessionalRowDTO).safeParse(result).success).toBe(true);
    expect(result.items.map((p) => p.id).sort()).toEqual(['p2', 'p3']);
    // o Silva em 2 centros aparece com os 2 vínculos (ambos em C*)
    expect(result.items.find((p) => p.id === 'p2')?.centers).toHaveLength(2);
  });

  it('listProfessionals mostra só os vínculos com centros em C*', async () => {
    const { directory } = setup();
    const result = await directory.listProfessionals({ states: ['PE'], q: 'silva' }, page);
    expect(result.items.find((p) => p.id === 'p2')?.centers.map((c) => c.id)).toEqual(['c1']);
  });

  it('listEquipments com modalities=[rTMS] → só rTMS; ordenação padrão é por unidades', async () => {
    const { directory } = setup();
    const result = await directory.listEquipments({ modalities: ['rTMS'] }, page);
    expect(result.items.every((e) => e.modalities.includes('rTMS'))).toBe(true);
    expect(result.total).toBe(3);
  });

  it('page acima do total devolve a última página', async () => {
    const { directory } = setup();
    const result = await directory.listCenters({}, { page: 99, pageSize: 4 });
    expect(result.page).toBe(3);
    expect(result.items).toHaveLength(1);
  });

  it('um repositório que lança RepositoryError faz o serviço propagar RepositoryError', async () => {
    const { directory, repo } = setup();
    repo.failing = true;
    await expect(directory.listCenters({}, page)).rejects.toBeInstanceOf(RepositoryError);
  });
});

describe('CenterService', () => {
  it('devolve o detalhe completo, ignorando filtros', async () => {
    const { center } = setup();
    const detail = await center.getCenterDetail('c1');
    expect(CenterDetailDTO.safeParse(detail).success).toBe(true);
    expect(detail?.team.length).toBe(3);
  });

  it("getCenterDetail('inexistente') → null", async () => {
    const { center } = setup();
    expect(await center.getCenterDetail('inexistente')).toBeNull();
  });
});

describe('ExportService', () => {
  it('centers/csv: nome do arquivo com a data injetada e content-type CSV', async () => {
    const { exporter } = setup();
    const file = await exporter.export({}, 'centers', 'csv');
    expect(file.filename).toBe('napen-centers-2026-11-12.csv');
    expect(file.contentType).toBe('text/csv; charset=utf-8');
    expect(file.body.startsWith('﻿ID;Nome;')).toBe(true);
    expect(file.body.split('\r\n').filter(Boolean)).toHaveLength(1 + 9);
  });

  it('exporta TODA a aba com os filtros, sem paginação', async () => {
    const { exporter } = setup();
    const file = await exporter.export({ states: ['SP'] }, 'centers', 'csv');
    expect(file.body.split('\r\n').filter(Boolean)).toHaveLength(1 + 2);
  });

  it('professionals/json: envelope válido com total e filtros', async () => {
    const { exporter } = setup();
    const file = await exporter.export({ q: 'silva' }, 'professionals', 'json');
    expect(file.filename).toBe('napen-professionals-2026-11-12.json');
    expect(file.contentType).toBe('application/json; charset=utf-8');
    const envelope = ExportEnvelopeDTO.parse(JSON.parse(file.body));
    expect(envelope).toMatchObject({ tab: 'professionals', total: 2, filters: { q: 'silva' } });
    expect(envelope.generatedAt).toBe('2026-11-12T15:30:00.000Z');
  });

  it('equipments/csv: uma linha por equipamento, inclusive o de quantity 0', async () => {
    const { exporter } = setup();
    const file = await exporter.export({}, 'equipments', 'csv');
    expect(file.body.split('\r\n').filter(Boolean)).toHaveLength(1 + 10);
  });

  it('centers/json: itens são o CenterDetailDTO completo', async () => {
    const { exporter } = setup();
    const file = await exporter.export({ states: ['PE'] }, 'centers', 'json');
    const envelope = JSON.parse(file.body) as { items: { team?: unknown }[]; total: number };
    expect(envelope.total).toBe(2);
    expect(envelope.items.every((i) => Array.isArray(i.team))).toBe(true);
  });
});

describe('relógio padrão (sem `now` injetado)', () => {
  it('dashboard e export usam a data atual', async () => {
    const repo = new SwitchableRepository(miniDataset);
    const loader = createDatasetLoader({
      repository: repo,
      cache: new InMemorySnapshotCache(),
      logError: () => {},
    });
    const view = await createDashboardService({ loadIndex: loader.loadIndex }).getDashboard({});
    expect(Math.abs(Date.parse(view.meta.generatedAt) - Date.now())).toBeLessThan(5000);

    const file = await createExportService({ loadIndex: loader.loadIndex }).export(
      {},
      'centers',
      'csv',
    );
    expect(file.filename).toMatch(/^napen-centers-\d{4}-\d{2}-\d{2}\.csv$/);
  });
});
