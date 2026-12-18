import 'server-only';

import { cache as reactCache } from 'react';

import type { INapenDataRepository } from './repositories/INapenDataRepository';
import { MockNapenRepository } from './repositories/mock/MockNapenRepository';
import { CsvSheetSource } from './repositories/spreadsheet/CsvSheetSource';
import { FORMS_DEFAULT_TAB_NAME } from './repositories/spreadsheet/forms-to-dataset';
import { GoogleSheetsSource } from './repositories/spreadsheet/google/GoogleSheetsSource';
import { SpreadsheetNapenRepository } from './repositories/spreadsheet/SpreadsheetNapenRepository';
import { resolveMunicipio } from './reference/municipios';
import { type DatasetLoader, createDatasetLoader } from './services/dataset-loader';
import { createAdminService, type AdminService } from './services/admin.service';
import { createCenterService, type CenterService } from './services/center.service';
import { createDashboardService, type DashboardService } from './services/dashboard.service';
import { createDirectoryService, type DirectoryService } from './services/directory.service';
import { createExportService, type ExportService } from './services/export.service';
import { createFreshnessService, type FreshnessService } from './services/freshness.service';
import { createNextSnapshotCache } from './services/next-snapshot-cache';

// Composition root (SPEC §10): o ÚNICO lugar que conhece as implementações concretas do repositório.

export type DataSource = 'mock' | 'csv' | 'sheets';
const DATA_SOURCES: readonly DataSource[] = ['mock', 'csv', 'sheets'];

const DEFAULT_CSV_PATH = 'Respostas – III Censo NAPeN - Respostas ao formulário 1.csv';

type Env = Readonly<Record<string, string | undefined>>;

/** `NAPEN_DATA_SOURCE`: `mock` (padrão) ou `sheets`. Valor desconhecido → erro na inicialização. */
export function resolveDataSource(env: Env): DataSource {
  const raw = env.NAPEN_DATA_SOURCE?.trim();
  if (raw === undefined || raw === '') return 'mock';
  const known = DATA_SOURCES.find((source) => source === raw);
  if (known === undefined) {
    throw new Error(
      `NAPEN_DATA_SOURCE="${raw}" é inválido. Valores aceitos: ${DATA_SOURCES.join(', ')}.`,
    );
  }
  return known;
}

export interface SheetsConfig {
  sheetId: string;
  serviceAccountEmail: string;
  privateKey: string;
  webhookSecret: string;
}

const MIN_WEBHOOK_SECRET_LENGTH = 32;

/**
 * Variáveis do modo planilha (SPEC §16A.5). Falta alguma → erro de inicialização que LISTA todas
 * as que faltam (e nunca imprime valores). O segredo do webhook precisa ter ao menos 32 caracteres.
 */
export function readSheetsConfig(env: Env): SheetsConfig {
  const read = (name: string): string => env[name]?.trim() ?? '';
  const required = [
    'NAPEN_SHEET_ID',
    'GOOGLE_SERVICE_ACCOUNT_EMAIL',
    'GOOGLE_PRIVATE_KEY',
    'NAPEN_WEBHOOK_SECRET',
  ] as const;
  const missing = required.filter((name) => read(name) === '');
  if (missing.length > 0) {
    throw new Error(
      `NAPEN_DATA_SOURCE="sheets" exige as variáveis de ambiente: ${missing.join(', ')}. Veja o .env.example.`,
    );
  }
  if (read('NAPEN_WEBHOOK_SECRET').length < MIN_WEBHOOK_SECRET_LENGTH) {
    throw new Error(
      `NAPEN_WEBHOOK_SECRET precisa ter ao menos ${MIN_WEBHOOK_SECRET_LENGTH} caracteres.`,
    );
  }
  return {
    sheetId: read('NAPEN_SHEET_ID'),
    serviceAccountEmail: read('GOOGLE_SERVICE_ACCOUNT_EMAIL'),
    privateKey: read('GOOGLE_PRIVATE_KEY'),
    webhookSecret: read('NAPEN_WEBHOOK_SECRET'),
  };
}

export function createRepository(env: Env): INapenDataRepository {
  const formsTabName = env.NAPEN_SHEET_TAB?.trim() || FORMS_DEFAULT_TAB_NAME;
  switch (resolveDataSource(env)) {
    case 'mock':
      return new MockNapenRepository();
    case 'csv': {
      const csvPath = env.NAPEN_CSV_PATH?.trim() || DEFAULT_CSV_PATH;
      return new SpreadsheetNapenRepository(
        new CsvSheetSource(csvPath, formsTabName),
        resolveMunicipio,
        () => new Date(),
        formsTabName,
      );
    }
    case 'sheets': {
      const config = readSheetsConfig(env);
      return new SpreadsheetNapenRepository(
        new GoogleSheetsSource({
          sheetId: config.sheetId,
          serviceAccountEmail: config.serviceAccountEmail,
          privateKey: config.privateKey,
        }),
        resolveMunicipio,
        () => new Date(),
        formsTabName,
      );
    }
  }
}

export interface Services {
  dashboard: DashboardService;
  directory: DirectoryService;
  center: CenterService;
  export: ExportService;
  admin: AdminService;
  freshness: FreshnessService;
}

let repository: INapenDataRepository | undefined;
let loader: DatasetLoader | undefined;
let services: Services | undefined;

/** Singleton por processo. */
export function getRepository(): INapenDataRepository {
  repository ??= createRepository(process.env);
  return repository;
}

/** Carregador do snapshot/índice (também usado pelo serviço de atualização, T39). */
export function getDatasetLoader(): DatasetLoader {
  loader ??= createDatasetLoader({ repository: getRepository(), cache: createNextSnapshotCache() });
  return loader;
}

export function getServices(): Services {
  if (services) return services;
  const base = getDatasetLoader();
  // `React.cache` deduplica a leitura dentro de UMA requisição (fora do RSC ele pode não existir).
  const loadIndex: () => ReturnType<DatasetLoader['loadIndex']> =
    typeof reactCache === 'function' ? reactCache(base.loadIndex) : base.loadIndex;
  const deps = { loadIndex };
  services = {
    dashboard: createDashboardService(deps),
    directory: createDirectoryService(deps),
    center: createCenterService(deps),
    export: createExportService(deps),
    admin: createAdminService({ getSnapshot: base.getCachedSnapshot }),
    freshness: createFreshnessService({
      getSnapshot: base.getCachedSnapshot,
      invalidate: base.invalidate,
    }),
  };
  return services;
}

/** Só para testes: descarta os singletons. */
export function resetContainerForTests(): void {
  repository = undefined;
  loader = undefined;
  services = undefined;
}
