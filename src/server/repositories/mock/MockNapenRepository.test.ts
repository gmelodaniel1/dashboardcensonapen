import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../../test/fixtures/mini-dataset';
import { describeRepositoryContract } from '../../../../test/contracts/repository.contract';
import { RepositoryError } from '../INapenDataRepository';
import { deepFreeze } from '../deep-freeze';
import { MockNapenRepository } from './MockNapenRepository';
import { stableHash } from './stable-hash';

// Contrato completo com o mini-dataset (o gerador entra no T10).
describeRepositoryContract('Mock(mini)', async () => new MockNapenRepository(miniDataset), {
  expectNoIssues: true,
});

/** Primeiro item da lista; falha com clareza se vazia (o projeto proíbe `!`). */
function first<T>(list: readonly T[]): T {
  const item = list[0];
  if (item === undefined) throw new Error('lista vazia');
  return item;
}

describe('MockNapenRepository', () => {
  it('devolve as entidades do dataset injetado', async () => {
    const repo = new MockNapenRepository(miniDataset);
    expect(await repo.listCenters()).toHaveLength(miniDataset.centers.length);
    expect(await repo.listProfessionals()).toHaveLength(miniDataset.professionals.length);
    expect(await repo.listAffiliations()).toHaveLength(miniDataset.affiliations.length);
    expect(await repo.listEquipments()).toHaveLength(miniDataset.equipments.length);
    expect(await repo.listServices()).toHaveLength(miniDataset.services.length);
    expect(await repo.getDataIssues()).toEqual([]);
  });

  it('dataset com afiliação órfã lança RepositoryError listando as issues', () => {
    const bad = structuredClone(miniDataset);
    bad.affiliations.push({ centerId: 'c1', professionalId: 'fantasma', role: 'Pesquisador' });
    const build = () => new MockNapenRepository(bad);
    expect(build).toThrow(RepositoryError);
    expect(build).toThrow(/DANGLING_REF/);
  });

  it('dataset que viola o schema lança RepositoryError', () => {
    const bad = structuredClone(miniDataset);
    bad.centers[0] = { ...first(bad.centers), joinedYear: 1999 };
    expect(() => new MockNapenRepository(bad)).toThrow(RepositoryError);
  });

  it('ListOptions é aceito e ignorado', async () => {
    const repo = new MockNapenRepository(miniDataset);
    const all = await repo.listCenters();
    expect(await repo.listCenters({ ids: ['c1'] })).toHaveLength(all.length);
    expect(await repo.listServices({ centerIds: ['c1'] })).toHaveLength(
      miniDataset.services.length,
    );
  });

  it('mutar um item retornado lança TypeError e a próxima leitura não muda', async () => {
    const repo = new MockNapenRepository(miniDataset);
    const [first] = await repo.listCenters();
    const original = first?.name;
    expect(() => {
      (first as { name: string }).name = 'X';
    }).toThrow(TypeError);
    expect(() => {
      (first as { location: { city: string } }).location.city = 'X';
    }).toThrow(TypeError);
    expect(() => {
      (first?.declaredPillars as string[]).push('X');
    }).toThrow(TypeError);
    expect((await repo.listCenters())[0]?.name).toBe(original);
  });

  it('não congela nem altera o dataset original do chamador', async () => {
    const ds = structuredClone(miniDataset);
    new MockNapenRepository(ds);
    expect(Object.isFrozen(ds)).toBe(false);
    expect(Object.isFrozen(ds.centers[0])).toBe(false);
    expect(ds).toEqual(miniDataset);
  });

  it('a lista devolvida também é imutável', async () => {
    const repo = new MockNapenRepository(miniDataset);
    const list = (await repo.listCenters()) as unknown[];
    expect(() => list.push({})).toThrow(TypeError);
  });

  it('version é estável para o mesmo dataset e muda quando um valor muda', async () => {
    const a = await new MockNapenRepository(miniDataset).getVersion();
    const b = await new MockNapenRepository(structuredClone(miniDataset)).getVersion();
    expect(b.version).toBe(a.version);

    const changed = structuredClone(miniDataset);
    changed.equipments[0] = { ...first(changed.equipments), quantity: 99 };
    const c = await new MockNapenRepository(changed).getVersion();
    expect(c.version).not.toBe(a.version);
  });

  it('updatedAt é a data mais recente entre os centros (determinística)', async () => {
    const { updatedAt } = await new MockNapenRepository(miniDataset).getVersion();
    const latest = miniDataset.centers
      .map((c) => c.updatedAt)
      .sort()
      .at(-1);
    expect(new Date(updatedAt).getTime()).toBe(new Date(latest ?? '').getTime());
  });
});

describe('stableHash', () => {
  it('é igual para objetos com chaves em ordem diferente', () => {
    expect(stableHash({ a: 1, b: { c: [1, 2], d: 'x' } })).toBe(
      stableHash({ b: { d: 'x', c: [1, 2] }, a: 1 }),
    );
  });

  it('muda quando um valor muda, e a ordem dos arrays importa', () => {
    expect(stableHash({ a: 1 })).not.toBe(stableHash({ a: 2 }));
    expect(stableHash([1, 2])).not.toBe(stableHash([2, 1]));
  });

  it('distingue tipos (1 vs "1", null vs ausente)', () => {
    expect(stableHash({ a: 1 })).not.toBe(stableHash({ a: '1' }));
    expect(stableHash({ a: null })).not.toBe(stableHash({}));
  });

  it('devolve hex de 8 caracteres', () => {
    expect(stableHash({ x: 1 })).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe('deepFreeze', () => {
  it('congela objetos e arrays aninhados', () => {
    const frozen = deepFreeze({ a: { b: [{ c: 1 }] } });
    expect(Object.isFrozen(frozen)).toBe(true);
    expect(Object.isFrozen(frozen.a)).toBe(true);
    expect(Object.isFrozen(frozen.a.b)).toBe(true);
    expect(Object.isFrozen(frozen.a.b[0])).toBe(true);
  });

  it('aceita valores primitivos e estruturas já congeladas', () => {
    expect(deepFreeze(1)).toBe(1);
    const once = deepFreeze({ x: 1 });
    expect(deepFreeze(once)).toBe(once);
  });
});
