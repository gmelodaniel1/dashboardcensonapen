import 'server-only';

import type {
  Center,
  CenterAffiliation,
  Equipment,
  NapenDataset,
  Professional,
  ServiceOffering,
} from '@/domain/schemas/entities';
import type { DatasetIssue } from '@/domain/validate-dataset';
import { resolveMunicipioCoords, type MunicipalityResolver } from '@/server/reference/municipios';

import {
  type DatasetVersion,
  type INapenDataRepository,
  type ListOptions,
  RepositoryError,
} from '../INapenDataRepository';
import { deepFreeze } from '../deep-freeze';
import type { ISheetSource } from './ISheetSource';
import { FORMS_DEFAULT_TAB_NAME, formsToDataset, isFormsTab } from './forms-to-dataset';
import { rowsToDataset } from './rows-to-dataset';
import { SHEET_NAMES } from './sheet-template';

interface Loaded {
  revision: string;
  versionInfo: DatasetVersion;
  data: NapenDataset;
  issues: readonly DatasetIssue[];
}

/**
 * Repositório sobre uma planilha (SPEC §16A.1, D22/D24/D25). Lê as abas UMA vez por revisão
 * (`version` = revisão do Drive); a cada chamada só confere a revisão, e chamadas simultâneas
 * compartilham a mesma conferência. Linhas inválidas são descartadas e viram `getDataIssues()`.
 * Qualquer falha da fonte vira `RepositoryError` (a API responde 503).
 */
export class SpreadsheetNapenRepository implements INapenDataRepository {
  private loaded: Loaded | undefined;
  private inflight: Promise<Loaded> | undefined;

  constructor(
    private readonly source: ISheetSource,
    private readonly resolveMunicipality: MunicipalityResolver,
    private readonly now: () => Date = () => new Date(),
    private readonly formsTabName: string = FORMS_DEFAULT_TAB_NAME,
  ) {}

  async getVersion(): Promise<DatasetVersion> {
    return (await this.ensureLoaded()).versionInfo;
  }

  async listCenters(_options?: ListOptions): Promise<readonly Center[]> {
    return (await this.ensureLoaded()).data.centers;
  }

  async listProfessionals(_options?: ListOptions): Promise<readonly Professional[]> {
    return (await this.ensureLoaded()).data.professionals;
  }

  async listAffiliations(_options?: ListOptions): Promise<readonly CenterAffiliation[]> {
    return (await this.ensureLoaded()).data.affiliations;
  }

  async listEquipments(_options?: ListOptions): Promise<readonly Equipment[]> {
    return (await this.ensureLoaded()).data.equipments;
  }

  async listServices(_options?: ListOptions): Promise<readonly ServiceOffering[]> {
    return (await this.ensureLoaded()).data.services;
  }

  async getDataIssues(): Promise<readonly DatasetIssue[]> {
    return (await this.ensureLoaded()).issues;
  }

  private ensureLoaded(): Promise<Loaded> {
    this.inflight ??= this.refresh().finally(() => {
      this.inflight = undefined;
    });
    return this.inflight;
  }

  private async refresh(): Promise<Loaded> {
    try {
      const { revision, modifiedAt } = await this.source.getRevision();
      if (this.loaded?.revision === revision) return this.loaded;

      const requestedTabs = [this.formsTabName, ...SHEET_NAMES];
      const tabs = await this.source.readTabs(requestedTabs);
      const formsTab = tabs.find(isFormsTab);
      const { dataset, issues } = formsTab
        ? formsToDataset(formsTab, this.resolveMunicipality, {
            modifiedAt,
            now: this.now(),
            resolveCoords: resolveMunicipioCoords,
          })
        : rowsToDataset(tabs, this.resolveMunicipality, { modifiedAt, now: this.now() });
      this.loaded = deepFreeze({
        revision,
        versionInfo: { version: revision, updatedAt: modifiedAt },
        data: dataset,
        issues,
      });
      return this.loaded;
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('Falha ao ler a planilha de dados.', { cause: error });
    }
  }
}
