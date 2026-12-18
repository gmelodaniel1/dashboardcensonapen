import 'server-only';

import type {
  Center,
  CenterAffiliation,
  Equipment,
  Professional,
  ServiceOffering,
} from '@/domain/schemas/entities';
import type { DatasetIssue } from '@/domain/validate-dataset';

/** Reservado para empurrar filtros ao banco no futuro (D21). O mock ignora. */
export interface ListOptions {
  ids?: readonly string[];
  centerIds?: readonly string[];
}

export interface DatasetVersion {
  /** Muda sempre que os dados mudam (hash, etag ou timestamp). */
  version: string;
  /** ISO 8601. */
  updatedAt: string;
}

/**
 * Fronteira de dados (SPEC §10). Devolve ENTIDADES (nunca DTOs), tudo assíncrono, e lança
 * `RepositoryError` em falhas de infraestrutura. Qualquer implementação (mock, planilha,
 * banco) precisa passar em `describeRepositoryContract`.
 */
export interface INapenDataRepository {
  getVersion(): Promise<DatasetVersion>;
  listCenters(options?: ListOptions): Promise<readonly Center[]>;
  listProfessionals(options?: ListOptions): Promise<readonly Professional[]>;
  listAffiliations(options?: ListOptions): Promise<readonly CenterAffiliation[]>;
  listEquipments(options?: ListOptions): Promise<readonly Equipment[]>;
  listServices(options?: ListOptions): Promise<readonly ServiceOffering[]>;
  /** D25: problemas encontrados na última carga. O mock devolve sempre `[]`. */
  getDataIssues(): Promise<readonly DatasetIssue[]>;
}

/** Erro de infraestrutura do repositório. A API o traduz em HTTP 503. */
export class RepositoryError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'RepositoryError';
  }
}
