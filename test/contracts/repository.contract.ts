import { describe, expect, it } from 'vitest';

import {
  Center,
  CenterAffiliation,
  Equipment,
  NapenDataset,
  Professional,
  ServiceOffering,
} from '@/domain/schemas/entities';
import { validateDataset } from '@/domain/validate-dataset';
import type { INapenDataRepository } from '@/server/repositories/INapenDataRepository';

export interface RepositoryContractOptions {
  /** `true` (mock): `getDataIssues()` precisa ser `[]`. Fontes tolerantes (planilha suja) deixam `false`. */
  expectNoIssues?: boolean;
}

/** Lê o dataset completo pela interface do repositório. */
async function readAll(repo: INapenDataRepository): Promise<NapenDataset> {
  const [centers, professionals, affiliations, equipments, services] = await Promise.all([
    repo.listCenters(),
    repo.listProfessionals(),
    repo.listAffiliations(),
    repo.listEquipments(),
    repo.listServices(),
  ]);
  return {
    centers: [...centers],
    professionals: [...professionals],
    affiliations: [...affiliations],
    equipments: [...equipments],
    services: [...services],
  };
}

/** Tenta mutar o item; devolve `true` se a mutação "pegou" (o que o contrato proíbe). */
function mutationSticks(item: object, key: string): boolean {
  try {
    (item as Record<string, unknown>)[key] = '__MUTADO__';
  } catch {
    return false; // objeto congelado em strict mode lança TypeError
  }
  return (item as Record<string, unknown>)[key] === '__MUTADO__';
}

/**
 * Suíte de contrato do repositório (SPEC §17.2). Toda implementação de
 * `INapenDataRepository` roda esta mesma suíte.
 */
export function describeRepositoryContract(
  name: string,
  factory: () => Promise<INapenDataRepository>,
  opts: RepositoryContractOptions = {},
): void {
  describe(`contrato do repositório: ${name}`, () => {
    it('1. todas as listas passam nos schemas Zod das entidades', async () => {
      const repo = await factory();
      const ds = await readAll(repo);
      for (const [schema, list] of [
        [Center, ds.centers],
        [Professional, ds.professionals],
        [CenterAffiliation, ds.affiliations],
        [Equipment, ds.equipments],
        [ServiceOffering, ds.services],
      ] as const) {
        for (const item of list) {
          const result = schema.safeParse(item);
          expect(result.success, result.success ? '' : JSON.stringify(result.error.issues)).toBe(
            true,
          );
        }
      }
      expect(NapenDataset.safeParse(ds).success).toBe(true);
    });

    it('2. o dataset entregue passa em validateDataset sem issues', async () => {
      const repo = await factory();
      expect(validateDataset(await readAll(repo))).toEqual([]);
    });

    it('3. referências íntegras (centerId, professionalId)', async () => {
      const ds = await readAll(await factory());
      const centers = new Set(ds.centers.map((c) => c.id));
      const professionals = new Set(ds.professionals.map((p) => p.id));
      for (const a of ds.affiliations) {
        expect(centers.has(a.centerId), `vínculo → centro ${a.centerId}`).toBe(true);
        expect(professionals.has(a.professionalId), `vínculo → pessoa ${a.professionalId}`).toBe(
          true,
        );
      }
      for (const e of ds.equipments) expect(centers.has(e.centerId)).toBe(true);
      for (const s of ds.services) expect(centers.has(s.centerId)).toBe(true);
    });

    it('4. getVersion é estável entre chamadas sem mudança e tem a forma esperada', async () => {
      const repo = await factory();
      const first = await repo.getVersion();
      const second = await repo.getVersion();
      expect(first.version.length).toBeGreaterThan(0);
      expect(Number.isNaN(Date.parse(first.updatedAt))).toBe(false);
      expect(second).toEqual(first);
    });

    it('5. os objetos retornados não podem ser mutados', async () => {
      const repo = await factory();
      const centers = await repo.listCenters();
      const first = centers[0];
      if (first === undefined) throw new Error('o dataset do teste precisa ter ao menos 1 centro');

      expect(mutationSticks(first, 'name')).toBe(false);
      const again = await repo.listCenters();
      expect(again[0]?.name).toBe(first.name);
      expect(again[0]?.name).not.toBe('__MUTADO__');
    });

    it('6. as listas são Promises', async () => {
      const repo = await factory();
      expect(repo.getVersion()).toBeInstanceOf(Promise);
      expect(repo.listCenters()).toBeInstanceOf(Promise);
      expect(repo.listProfessionals()).toBeInstanceOf(Promise);
      expect(repo.listAffiliations()).toBeInstanceOf(Promise);
      expect(repo.listEquipments()).toBeInstanceOf(Promise);
      expect(repo.listServices()).toBeInstanceOf(Promise);
      expect(repo.getDataIssues()).toBeInstanceOf(Promise);
    });

    it('7. ListOptions é aceito (pode ser ignorado) e a lista continua válida', async () => {
      const repo = await factory();
      const all = await repo.listCenters();
      const first = all[0];
      if (first === undefined) throw new Error('o dataset do teste precisa ter ao menos 1 centro');
      const filtered = await repo.listCenters({ ids: [first.id] });
      expect(Array.isArray(filtered)).toBe(true);
      expect(filtered.some((c) => c.id === first.id)).toBe(true);
      await expect(repo.listEquipments({ centerIds: [first.id] })).resolves.toBeInstanceOf(Array);
    });

    it('8. getDataIssues devolve uma lista (vazia no mock)', async () => {
      const repo = await factory();
      const issues = await repo.getDataIssues();
      expect(Array.isArray(issues)).toBe(true);
      if (opts.expectNoIssues === true) expect(issues).toEqual([]);
    });
  });
}
