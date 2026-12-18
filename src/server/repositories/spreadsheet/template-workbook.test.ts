import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';

import { resolveMunicipio } from '@/server/reference/municipios';
import { generateDataset } from '@/server/repositories/mock/generator';

import { rowsToDataset } from './rows-to-dataset';
import { SHEET_NAMES, SHEET_TABS } from './sheet-template';
import { buildTemplateWorkbook, LEIA_ME_SHEET, workbookToTabs } from './template-workbook';

const dataset = generateDataset({ seed: 2018 });

/** Passa pelo formato .xlsx de verdade (escreve e relê), como o Google Sheets faria. */
async function roundTrip(): Promise<ExcelJS.Workbook> {
  const buffer = await buildTemplateWorkbook(dataset).xlsx.writeBuffer();
  const loaded = new ExcelJS.Workbook();
  await loaded.xlsx.load(buffer);
  return loaded;
}

describe('planilha-modelo (xlsx)', () => {
  it('tem as 5 abas do modelo + LEIA-ME, com os cabeçalhos exatos de sheet-template.ts', async () => {
    const wb = await roundTrip();
    expect(wb.worksheets.map((w) => w.name)).toEqual([...SHEET_NAMES, LEIA_ME_SHEET]);

    for (const spec of SHEET_TABS) {
      const sheet = wb.getWorksheet(spec.sheetName);
      const header = (sheet?.getRow(1).values as unknown[]).slice(1);
      expect(header).toEqual(spec.columns.map((c) => c.name));
    }
  });

  it('o número de linhas de cada aba é o do dataset', async () => {
    const wb = await roundTrip();
    const counts = {
      Centros: dataset.centers.length,
      Profissionais: dataset.professionals.length,
      Vinculos: dataset.affiliations.length,
      Equipamentos: dataset.equipments.length,
      Servicos: dataset.services.length,
    };
    for (const [name, count] of Object.entries(counts)) {
      expect(wb.getWorksheet(name)?.actualRowCount).toBe(count + 1);
    }
  });

  it('cabeçalho em negrito, linha 1 congelada e lista suspensa nas colunas de valor único', async () => {
    const sheet = (await roundTrip()).getWorksheet('Centros');
    expect(sheet?.getRow(1).font?.bold).toBe(true);
    expect(sheet?.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });

    const columns = SHEET_TABS[0]?.columns ?? [];
    const tipoCol = columns.findIndex((c) => c.name === 'tipo') + 1;
    const validation = sheet?.getCell(2, tipoCol).dataValidation;
    expect(validation?.type).toBe('list');
    expect(validation?.formulae?.[0]).toContain('Acadêmico/Público');

    // coluna de lista (várias opções) não tem lista suspensa
    const pilares = columns.findIndex((c) => c.name === 'pilares') + 1;
    expect(sheet?.getCell(2, pilares).dataValidation?.type).toBeUndefined();
  });

  it('as colunas de enum de valor único são exatamente as pedidas (UF e papel incluídos)', () => {
    const withOptions = SHEET_TABS.flatMap((t) =>
      t.columns.filter((c) => c.options).map((c) => `${t.sheetName}.${c.name}`),
    );
    expect(withOptions).toEqual([
      'Centros.tipo',
      'Centros.natureza_juridica',
      'Centros.uf',
      'Profissionais.titulacao',
      'Profissionais.profissao',
      'Vinculos.papel',
      'Equipamentos.anvisa',
      'Servicos.pilar',
    ]);
  });

  it('o LEIA-ME descreve as regras da SPEC §16A.2', async () => {
    const sheet = (await roundTrip()).getWorksheet(LEIA_ME_SHEET);
    const text: string[] = [];
    sheet?.eachRow((row) =>
      text.push(String(row.getCell(1).value ?? ''), String(row.getCell(2).value ?? '')),
    );
    const all = text.join('\n');
    expect(all).toMatch(/linha 1/i);
    expect(all).toMatch(/Sim\/Não/);
    expect(all).toMatch(/ETCC/);
    expect(all).toMatch(/vírgula/);
    expect(all).toMatch(/codigo_ibge/);
    for (const spec of SHEET_TABS) expect(all).toContain(spec.sheetName);
  });

  it('ida e volta: ler o .xlsx como SheetTab[] → rowsToDataset = generateDataset(2018), 0 issues', async () => {
    const tabs = workbookToTabs(await roundTrip());
    const result = rowsToDataset(tabs, resolveMunicipio);
    expect(result.issues).toEqual([]);
    const expected = {
      ...dataset,
      centers: dataset.centers.map(
        ({ publicOnMap: _p, ageGroups: _a, status: _s, ...rest }) => rest,
      ),
    };
    expect(result.dataset).toEqual(expected);
  });

  it('workbookToTabs ignora abas fora do modelo e células vazias viram ""', async () => {
    const wb = await roundTrip();
    const tabs = workbookToTabs(wb);
    expect(tabs.map((t) => t.name)).toEqual([...SHEET_NAMES]);
    const centers = tabs[0];
    expect(centers?.rows[0]?.rowNumber).toBe(2);
    expect(centers?.rows.every((r) => r.cells.length === centers.header.length)).toBe(true);
  });
});
