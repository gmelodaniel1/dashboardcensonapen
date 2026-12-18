import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../../test/fixtures/mini-dataset';
import { tab, tabNamed, validTabs, withCell, withTab } from '../../../../test/fixtures/sheet-rows';
import { NapenDataset } from '@/domain/schemas/entities';
import { validateDataset } from '@/domain/validate-dataset';
import { resolveMunicipio } from '@/server/reference/municipios';

import { datasetToRows } from './dataset-to-rows';
import type { SheetTab } from './ISheetSource';
import { rowsToDataset } from './rows-to-dataset';

const NOW = new Date('2026-11-12T12:00:00Z');
const parse = (tabs: SheetTab[], modifiedAt?: string) =>
  rowsToDataset(tabs, resolveMunicipio, { now: NOW, ...(modifiedAt ? { modifiedAt } : {}) });

/** Critério de aceite: o resultado SEMPRE satisfaz a SPEC §4.1 e o schema. */
function expectValid(result: ReturnType<typeof parse>): void {
  expect(NapenDataset.safeParse(result.dataset).success).toBe(true);
  expect(validateDataset(result.dataset, NOW)).toEqual([]);
}

describe('G9 · ida e volta', () => {
  it('rowsToDataset(datasetToRows(mini)) é igual ao mini, sem issues', () => {
    const result = parse(datasetToRows(miniDataset));
    expect(result.issues).toEqual([]);
    expect(result.dataset).toEqual(miniDataset);
  });
});

describe('G1 · ordem das colunas e colunas extras', () => {
  it('lê normalmente com colunas invertidas, uma extra e cabeçalho com outra grafia', () => {
    const tabs = validTabs();
    const professionals = tabNamed(tabs, 'Profissionais');
    const order = [...professionals.header.keys()].reverse();
    const shuffled: SheetTab = {
      ...professionals,
      header: ['Observações', ...order.map((i) => professionals.header[i] ?? '')].map((h) =>
        h === 'nome_completo' ? 'Nome Completo' : h,
      ),
      rows: professionals.rows.map((r) => ({
        rowNumber: r.rowNumber,
        cells: ['anotação interna', ...order.map((i) => r.cells[i] ?? '')],
      })),
    };
    const result = parse(withTab(tabs, shuffled));
    expect(result.issues).toEqual([]);
    expect(result.dataset).toEqual(miniDataset);
  });
});

describe('G2 · coluna obrigatória ausente', () => {
  it('MISSING_COLUMN descarta a aba inteira; as outras seguem', () => {
    const tabs = validTabs();
    const equipments = tabNamed(tabs, 'Equipamentos');
    const col = equipments.header.indexOf('fabricante');
    const broken: SheetTab = {
      ...equipments,
      header: equipments.header.filter((_, i) => i !== col),
      rows: equipments.rows.map((r) => ({ ...r, cells: r.cells.filter((_, i) => i !== col) })),
    };
    const result = parse(withTab(tabs, broken));

    expect(result.issues).toEqual([
      expect.objectContaining({
        code: 'MISSING_COLUMN',
        entity: 'equipments',
        sheet: 'Equipamentos',
        sheetRow: 1,
        column: 'fabricante',
      }),
    ]);
    expect(result.dataset.equipments).toEqual([]);
    expect(result.dataset.centers).toEqual(miniDataset.centers);
    expect(result.dataset.services).toEqual(miniDataset.services);
    expectValid(result);
  });

  it('aba inexistente também gera MISSING_COLUMN', () => {
    const result = parse(validTabs().filter((t) => t.name !== 'Servicos'));
    expect(result.issues[0]).toMatchObject({ code: 'MISSING_COLUMN', sheet: 'Servicos' });
    expect(result.dataset.services).toEqual([]);
    expectValid(result);
  });
});

describe('G3 · enums por rótulo e apelidos', () => {
  it('"acadêmico/público" e "ETCC; EMTr" viram PUBLIC_ACADEMIC e [tDCS, rTMS]', () => {
    let tabs = withCell(validTabs(), 'Centros', 2, 'tipo', 'acadêmico/público');
    tabs = withCell(tabs, 'Equipamentos', 2, 'modalidades', 'ETCC; EMTr');
    const result = parse(tabs);
    expect(result.issues).toEqual([]);
    expect(result.dataset.centers[0]?.type).toBe('PUBLIC_ACADEMIC');
    expect(result.dataset.equipments[0]?.modalities).toEqual(['tDCS', 'rTMS']);
  });
});

describe('G4 · célula inválida', () => {
  it('uf = "XX" → INVALID_CELL com aba, linha e coluna; o centro sai', () => {
    const result = parse(withCell(validTabs(), 'Centros', 3, 'uf', 'XX'));
    expect(result.issues.find((i) => i.code === 'INVALID_CELL')).toMatchObject({
      entity: 'centers',
      sheet: 'Centros',
      sheetRow: 3,
      column: 'uf',
      id: 'c2',
    });
    expect(result.dataset.centers.map((c) => c.id)).not.toContain('c2');
    expectValid(result);
  });

  it('"talvez" em membro_verificado → INVALID_CELL', () => {
    const result = parse(withCell(validTabs(), 'Centros', 2, 'membro_verificado', 'talvez'));
    expect(result.issues[0]).toMatchObject({
      code: 'INVALID_CELL',
      column: 'membro_verificado',
      sheetRow: 2,
    });
  });

  it('erros de schema apontam a coluna (e-mail inválido, Lattes malformado)', () => {
    let tabs = withCell(validTabs(), 'Centros', 2, 'email', 'sem-arroba');
    tabs = withCell(tabs, 'Profissionais', 2, 'lattes', 'http://lattes.cnpq.br/123');
    const result = parse(tabs);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'INVALID_CELL',
          sheet: 'Centros',
          column: 'email',
          sheetRow: 2,
        }),
        expect.objectContaining({
          code: 'INVALID_CELL',
          sheet: 'Profissionais',
          column: 'lattes',
          sheetRow: 2,
        }),
      ]),
    );
    expectValid(result);
  });

  it('campo obrigatório vazio', () => {
    const result = parse(withCell(validTabs(), 'Centros', 2, 'nome', '  '));
    expect(result.issues[0]).toMatchObject({ code: 'INVALID_CELL', column: 'nome', id: 'c1' });
  });

  it('latitude sem longitude é inválida e aponta a longitude', () => {
    const result = parse(withCell(validTabs(), 'Centros', 2, 'longitude', ''));
    expect(result.issues[0]).toMatchObject({ code: 'INVALID_CELL', column: 'longitude' });
  });

  it('todos os erros de uma mesma linha são relatados', () => {
    let tabs = withCell(validTabs(), 'Centros', 2, 'uf', 'XX');
    tabs = withCell(tabs, 'Centros', 2, 'ano_adesao', 'abc');
    const columns = parse(tabs)
      .issues.filter((i) => i.sheet === 'Centros')
      .map((i) => i.column);
    expect(columns).toEqual(expect.arrayContaining(['uf', 'ano_adesao']));
  });
});

describe('G5/G6 · código IBGE', () => {
  it('G5: codigo_ibge vazio + "sao paulo"/SP → 3550308', () => {
    let tabs = withCell(validTabs(), 'Centros', 3, 'codigo_ibge', '');
    tabs = withCell(tabs, 'Centros', 3, 'municipio', 'sao paulo');
    const result = parse(tabs);
    expect(result.issues).toEqual([]);
    expect(result.dataset.centers[1]?.location.cityIbgeCode).toBe('3550308');
  });

  it('G6: município inexistente → MUNICIPALITY_NOT_FOUND e o centro é descartado', () => {
    let tabs = withCell(validTabs(), 'Centros', 3, 'codigo_ibge', '');
    tabs = withCell(tabs, 'Centros', 3, 'municipio', 'Atlântida');
    const result = parse(tabs);
    expect(result.issues[0]).toMatchObject({
      code: 'MUNICIPALITY_NOT_FOUND',
      sheet: 'Centros',
      sheetRow: 3,
      column: 'municipio',
    });
    expect(result.dataset.centers.map((c) => c.id)).not.toContain('c2');
    expectValid(result);
  });

  it('codigo_ibge de outra UF → IBGE_UF_MISMATCH, centro descartado com a linha', () => {
    const result = parse(withCell(validTabs(), 'Centros', 2, 'codigo_ibge', '3550308'));
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: 'IBGE_UF_MISMATCH',
        id: 'c1',
        sheetRow: 2,
        sheet: 'Centros',
      }),
    );
    expectValid(result);
  });
});

describe('G7 · cascata', () => {
  it('centro descartado leva equipamentos, vínculos e profissionais órfãos, cada um com issue', () => {
    const tabs = validTabs();
    const centers = tabNamed(tabs, 'Centros');
    const row = centers.rows.find((r) => r.cells[centers.header.indexOf('id')] === 'c4');
    if (!row) throw new Error('fixture sem c4');
    const result = parse(withCell(tabs, 'Centros', row.rowNumber, 'uf', 'XX'));

    const codes = result.issues.map((i) => `${i.entity}:${i.code}`);
    expect(codes).toContain('centers:INVALID_CELL');
    expect(codes).toContain('equipments:DANGLING_REF');
    expect(codes).toContain('affiliations:DANGLING_REF');
    expect(result.dataset.equipments.some((e) => e.centerId === 'c4')).toBe(false);
    expect(result.dataset.affiliations.some((a) => a.centerId === 'c4')).toBe(false);

    const cascaded = result.issues.filter((i) => i.code === 'DANGLING_REF');
    expect(cascaded.every((i) => i.sheet !== undefined && i.sheetRow !== undefined)).toBe(true);
    expectValid(result);
  });

  it('profissional que só atuava no centro descartado vira ORPHAN_PROFESSIONAL com a linha', () => {
    const tabs = validTabs();
    const affiliations = tabNamed(tabs, 'Vinculos');
    // p2 atua em c1 e c2: tira o vínculo com c2 e derruba c1 → p2 fica sem nenhum vínculo.
    const kept = affiliations.rows.filter((r) => !(r.cells[0] === 'c2' && r.cells[1] === 'p2'));
    const edited = withTab(tabs, { ...affiliations, rows: kept });
    const result = parse(withCell(edited, 'Centros', 2, 'uf', 'XX'));

    const orphan = result.issues.find((i) => i.code === 'ORPHAN_PROFESSIONAL' && i.id === 'p2');
    expect(orphan).toMatchObject({ entity: 'professionals', sheet: 'Profissionais' });
    expect(orphan?.sheetRow).toBeGreaterThanOrEqual(2);
    expect(result.dataset.professionals.map((p) => p.id)).not.toContain('p2');
    expectValid(result);
  });
});

describe('G8 · números com vírgula', () => {
  it('latitude "-8,05" vira -8.05', () => {
    const result = parse(withCell(validTabs(), 'Centros', 2, 'latitude', '-8,05'));
    expect(result.issues).toEqual([]);
    expect(result.dataset.centers[0]?.location.coordinates?.lat).toBe(-8.05);
  });
});

describe('outros cenários', () => {
  it('linha totalmente vazia não gera issue', () => {
    const tabs = validTabs();
    const centers = tabNamed(tabs, 'Centros');
    const blank = { rowNumber: 99, cells: centers.header.map(() => '  ') };
    const result = parse(withTab(tabs, { ...centers, rows: [...centers.rows, blank] }));
    expect(result.issues).toEqual([]);
  });

  it('duas linhas com o mesmo id: a segunda sai com DUPLICATE_ID', () => {
    const tabs = validTabs();
    const centers = tabNamed(tabs, 'Centros');
    const first = centers.rows[0];
    if (!first) throw new Error('fixture vazio');
    const dup = { rowNumber: 50, cells: [...first.cells] };
    const result = parse(withTab(tabs, { ...centers, rows: [...centers.rows, dup] }));
    expect(result.issues).toEqual([
      expect.objectContaining({ code: 'DUPLICATE_ID', id: 'c1', sheet: 'Centros', sheetRow: 50 }),
    ]);
    expect(result.dataset.centers).toEqual(miniDataset.centers);
  });

  it('vínculo repetido → DUPLICATE_AFFILIATION', () => {
    const tabs = validTabs();
    const aff = tabNamed(tabs, 'Vinculos');
    const first = aff.rows[0];
    if (!first) throw new Error('fixture vazio');
    const dup = { rowNumber: 70, cells: [...first.cells] };
    const result = parse(withTab(tabs, { ...aff, rows: [...aff.rows, dup] }));
    expect(result.issues).toEqual([
      expect.objectContaining({ code: 'DUPLICATE_AFFILIATION', sheetRow: 70 }),
    ]);
  });

  it('membro_verificado = "S" → true', () => {
    const result = parse(withCell(validTabs(), 'Centros', 3, 'membro_verificado', 'S'));
    expect(result.dataset.centers[1]?.isVerifiedMember).toBe(true);
  });

  it('condicoes = "Acidente vascular cerebral, TOC" → [avc, toc]', () => {
    const tabs = withCell(
      validTabs(),
      'Servicos',
      2,
      'condicoes',
      'Acidente vascular cerebral, TOC',
    );
    expect(parse(tabs).dataset.services[0]?.conditionIds).toEqual(['avc', 'toc']);
  });

  it('atualizado_em vazio usa modifiedAt da planilha', () => {
    const tabs = withCell(validTabs(), 'Centros', 2, 'atualizado_em', '');
    const result = parse(tabs, '2026-11-01T08:00:00Z');
    expect(result.dataset.centers[0]?.updatedAt).toBe('2026-11-01T08:00:00Z');
  });

  it('ano_adesao no futuro → FUTURE_JOINED_YEAR e o centro sai', () => {
    const result = parse(withCell(validTabs(), 'Centros', 2, 'ano_adesao', '2031'));
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: 'FUTURE_JOINED_YEAR', id: 'c1', sheetRow: 2 }),
    );
    expectValid(result);
  });

  it('entrada completamente suja nunca lança e o resultado é válido', () => {
    const junk = [
      tab('Centros', ['id', 'nome'], [['x', 'y']]),
      tab('Profissionais', [], []),
      tab('Vinculos', ['id_centro', 'id_profissional', 'papel'], [['a', 'b', 'c']]),
    ];
    const result = parse(junk);
    expect(result.dataset.centers).toEqual([]);
    expect(result.issues.length).toBeGreaterThan(0);
    expectValid(result);
  });

  it('cabeçalhos em branco contam como colunas ausentes', () => {
    const result = parse([tab('Equipamentos', ['', '  '], [])]);
    expect(result.issues.filter((i) => i.sheet === 'Equipamentos' && i.column)).toHaveLength(8);
  });
});
