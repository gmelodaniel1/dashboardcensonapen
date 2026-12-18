import 'server-only';

import type { DatasetIssue } from '@/domain/validate-dataset';

import type { DatasetSnapshot } from './dataset-loader';

/** Relatório de qualidade dos dados da última carga (SPEC §12.2, D25). */
export interface DataIssuesReport {
  version: string;
  updatedAt: string;
  /** A fonte está fora do ar e o relatório é do último snapshot válido. */
  dataStale: boolean;
  total: number;
  issues: DatasetIssue[];
}

export interface AdminService {
  getDataIssues(): Promise<DataIssuesReport>;
}

export function createAdminService(deps: {
  getSnapshot: () => Promise<DatasetSnapshot>;
}): AdminService {
  return {
    async getDataIssues() {
      const snapshot = await deps.getSnapshot();
      return {
        version: snapshot.version,
        updatedAt: snapshot.updatedAt,
        dataStale: snapshot.dataStale,
        total: snapshot.issues.length,
        issues: snapshot.issues,
      };
    },
  };
}
