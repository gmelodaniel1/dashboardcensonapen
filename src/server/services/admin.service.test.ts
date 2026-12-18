import { describe, expect, it } from 'vitest';

import { createAdminService } from './admin.service';
import type { DatasetSnapshot } from './dataset-loader';

const snapshot: DatasetSnapshot = {
  version: 'r9',
  updatedAt: '2026-11-12T10:00:00Z',
  dataset: { centers: [], professionals: [], affiliations: [], equipments: [], services: [] },
  issues: [
    {
      code: 'INVALID_CELL',
      entity: 'centers',
      sheet: 'Centros',
      sheetRow: 3,
      column: 'uf',
      detail: 'x',
    },
  ],
  dataStale: true,
};

describe('createAdminService', () => {
  it('resume as issues do snapshot, com versão e indicador de dado desatualizado', async () => {
    const service = createAdminService({ getSnapshot: () => Promise.resolve(snapshot) });
    expect(await service.getDataIssues()).toEqual({
      version: 'r9',
      updatedAt: '2026-11-12T10:00:00Z',
      dataStale: true,
      total: 1,
      issues: snapshot.issues,
    });
  });
});
