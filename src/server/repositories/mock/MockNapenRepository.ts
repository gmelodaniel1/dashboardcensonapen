import 'server-only';

import { NapenDataset } from '@/domain/schemas/entities';
import { validateDataset } from '@/domain/validate-dataset';
import type { DatasetIssue } from '@/domain/validate-dataset';
import type {
  Center,
  CenterAffiliation,
  Equipment,
  Professional,
  ServiceOffering,
} from '@/domain/schemas/entities';

import {
  type DatasetVersion,
  type INapenDataRepository,
  type ListOptions,
  RepositoryError,
} from '../INapenDataRepository';
import { deepFreeze } from '../deep-freeze';
import { generateDataset } from './generator';
import { stableHash } from './stable-hash';

const DEFAULT_SEED = 2018;

/**
 * Repositório em memória (SPEC §10). Valida o dataset na construção (schema + invariantes) e
 * LANÇA se houver problema, ao contrário das fontes reais, que descartam e registram (D25).
 * Guarda uma cópia profundamente congelada; o dataset do chamador não é tocado.
 *
 * `ListOptions` é aceito e ignorado: o motor filtra em memória (D21).
 * Sem argumentos, usa o dataset gerado com a seed fixa 2018 (SPEC §10).
 */
export class MockNapenRepository implements INapenDataRepository {
  private readonly data: NapenDataset;
  private readonly versionInfo: DatasetVersion;

  constructor(dataset: NapenDataset = generateDataset({ seed: DEFAULT_SEED })) {
    const parsed = NapenDataset.safeParse(dataset);
    if (!parsed.success) {
      throw new RepositoryError(
        `Dataset inválido (schema): ${parsed.error.issues
          .slice(0, 5)
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; ')}`,
        { cause: parsed.error },
      );
    }

    const issues = validateDataset(parsed.data);
    if (issues.length > 0) {
      const shown = issues
        .slice(0, 10)
        .map((i) => `${i.code} [${i.entity}${i.id ? ` ${i.id}` : ''}] ${i.detail}`)
        .join('\n');
      const more = issues.length > 10 ? `\n… e mais ${issues.length - 10}` : '';
      throw new RepositoryError(`Dataset com ${issues.length} problema(s):\n${shown}${more}`);
    }

    // `parsed.data` já é uma cópia (o Zod reconstrói os objetos), então o congelamento
    // não afeta o dataset original do chamador.
    this.data = deepFreeze(parsed.data);
    this.versionInfo = deepFreeze({
      version: stableHash(this.data),
      // Determinístico: a data mais recente entre os centros (nada de `Date.now()`).
      updatedAt: latestUpdate(this.data.centers),
    });
  }

  getVersion(): Promise<DatasetVersion> {
    return Promise.resolve(this.versionInfo);
  }

  listCenters(_options?: ListOptions): Promise<readonly Center[]> {
    return Promise.resolve(this.data.centers);
  }

  listProfessionals(_options?: ListOptions): Promise<readonly Professional[]> {
    return Promise.resolve(this.data.professionals);
  }

  listAffiliations(_options?: ListOptions): Promise<readonly CenterAffiliation[]> {
    return Promise.resolve(this.data.affiliations);
  }

  listEquipments(_options?: ListOptions): Promise<readonly Equipment[]> {
    return Promise.resolve(this.data.equipments);
  }

  listServices(_options?: ListOptions): Promise<readonly ServiceOffering[]> {
    return Promise.resolve(this.data.services);
  }

  getDataIssues(): Promise<readonly DatasetIssue[]> {
    return Promise.resolve([]);
  }
}

function latestUpdate(centers: readonly Center[]): string {
  let latest = 0;
  for (const c of centers) latest = Math.max(latest, Date.parse(c.updatedAt));
  return new Date(latest).toISOString();
}
