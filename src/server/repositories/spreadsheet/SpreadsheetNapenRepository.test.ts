import { describe, expect, it } from 'vitest';

import { describeRepositoryContract } from '../../../../test/contracts/repository.contract';
import { FakeSheetSource } from '../../../../test/fakes/FakeSheetSource';
import { miniDataset } from '../../../../test/fixtures/mini-dataset';
import { validTabs, withCell } from '../../../../test/fixtures/sheet-rows';
import { resolveMunicipio } from '@/server/reference/municipios';

import { RepositoryError } from '../INapenDataRepository';
import { SpreadsheetNapenRepository } from './SpreadsheetNapenRepository';

const NOW = () => new Date('2026-11-12T12:00:00Z');
const make = (source: FakeSheetSource) =>
  new SpreadsheetNapenRepository(source, resolveMunicipio, NOW);

describeRepositoryContract(
  'SpreadsheetNapenRepository (planilha limpa)',
  () => Promise.resolve(make(new FakeSheetSource(validTabs()))),
  { expectNoIssues: true },
);

describeRepositoryContract(
  'SpreadsheetNapenRepository (planilha suja)',
  () => {
    // UF inválida derruba c2; município inexistente derruba c3; e-mail ruim derruba c4.
    let tabs = withCell(validTabs(), 'Centros', 3, 'uf', 'XX');
    tabs = withCell(tabs, 'Centros', 4, 'codigo_ibge', '');
    tabs = withCell(tabs, 'Centros', 4, 'municipio', 'Atlântida');
    tabs = withCell(tabs, 'Centros', 5, 'email', 'ruim');
    return Promise.resolve(make(new FakeSheetSource(tabs)));
  },
  { expectNoIssues: false },
);

describe('SpreadsheetNapenRepository', () => {
  it('entrega o dataset da planilha e a versão = revisão do Drive', async () => {
    const repo = make(new FakeSheetSource(validTabs(), '2026-11-12T10:00:00Z'));
    expect(await repo.listCenters()).toEqual(miniDataset.centers);
    expect(await repo.getVersion()).toEqual({ version: 'r1', updatedAt: '2026-11-12T10:00:00Z' });
    expect(await repo.getDataIssues()).toEqual([]);
  });

  it('planilha suja: descarta as linhas ruins e expõe as issues com aba e linha', async () => {
    const tabs = withCell(validTabs(), 'Centros', 3, 'uf', 'XX');
    const repo = make(new FakeSheetSource(tabs));
    expect((await repo.listCenters()).map((c) => c.id)).not.toContain('c2');
    const issues = await repo.getDataIssues();
    expect(issues).toContainEqual(
      expect.objectContaining({
        code: 'INVALID_CELL',
        sheet: 'Centros',
        sheetRow: 3,
        column: 'uf',
      }),
    );
  });

  it('mesma revisão: as abas são lidas 1 vez só, mesmo com várias chamadas', async () => {
    const source = new FakeSheetSource(validTabs());
    const repo = make(source);
    await repo.getVersion();
    await repo.listCenters();
    await repo.listServices();
    await repo.getDataIssues();
    expect(source.tabReads).toBe(1);
  });

  it('revisão nova: lê de novo e entrega os dados novos', async () => {
    const source = new FakeSheetSource(validTabs());
    const repo = make(source);
    expect((await repo.listCenters())[0]?.name).toBe(miniDataset.centers[0]?.name);

    source.setTabs(withCell(validTabs(), 'Centros', 2, 'nome', 'Nome editado'));
    expect((await repo.listCenters())[0]?.name).toBe('Nome editado');
    expect((await repo.getVersion()).version).toBe('r2');
    expect(source.tabReads).toBe(2);
  });

  it('chamadas simultâneas compartilham uma única conferência de revisão', async () => {
    const source = new FakeSheetSource(validTabs());
    const repo = make(source);
    await Promise.all([
      repo.getVersion(),
      repo.listCenters(),
      repo.listProfessionals(),
      repo.listAffiliations(),
      repo.listEquipments(),
      repo.listServices(),
      repo.getDataIssues(),
    ]);
    expect(source.revisionReads).toBe(1);
    expect(source.tabReads).toBe(1);
  });

  it('G10 · a fonte lança sem dado anterior → RepositoryError', async () => {
    const source = new FakeSheetSource(validTabs());
    source.failing = new Error('boom');
    const repo = make(source);
    await expect(repo.listCenters()).rejects.toBeInstanceOf(RepositoryError);
    await expect(repo.getVersion()).rejects.toBeInstanceOf(RepositoryError);
  });

  it('a falha não fica "presa": quando a fonte volta, o repositório se recupera', async () => {
    const source = new FakeSheetSource(validTabs());
    source.failing = new Error('boom');
    const repo = make(source);
    await expect(repo.listCenters()).rejects.toBeInstanceOf(RepositoryError);
    source.failing = null;
    expect(await repo.listCenters()).toHaveLength(miniDataset.centers.length);
  });

  it('com dado anterior, a falha continua sendo erro (quem serve o antigo é o carregador)', async () => {
    const source = new FakeSheetSource(validTabs());
    const repo = make(source);
    await repo.listCenters();
    source.failing = new RepositoryError('Google fora do ar');
    await expect(repo.getVersion()).rejects.toThrow('Google fora do ar');
  });

  it('erro da fonte que não é RepositoryError é embrulhado (sem vazar a mensagem original)', async () => {
    const source = new FakeSheetSource(validTabs());
    source.failing = new Error('segredo-interno');
    const error = await make(source)
      .getVersion()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RepositoryError);
    expect((error as Error).message).not.toContain('segredo-interno');
  });
});
