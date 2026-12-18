import ExcelJS from 'exceljs';

import type { NapenDataset } from '@/domain/schemas/entities';

import { datasetToRows } from './dataset-to-rows';
import type { SheetTab } from './ISheetSource';
import { SHEET_NAMES, SHEET_TABS } from './sheet-template';

// Planilha-modelo (SPEC §16A.6, D23): o dataset do mock vira um .xlsx com as 5 abas do modelo e
// uma aba LEIA-ME. O arquivo é importado no Google Sheets (Arquivo → Importar) para criar a
// planilha de teste. Este módulo só é usado pelo script `sheet:template` e pelos testes.

export const LEIA_ME_SHEET = 'LEIA-ME';

/** Linhas com validação de lista suspensa (as abas têm poucos milhares de linhas no máximo). */
const VALIDATION_LAST_ROW = 2000;

const RULES: readonly string[] = [
  'A linha 1 de cada aba é o cabeçalho; os dados começam na linha 2.',
  'As colunas são reconhecidas pelo NOME (sem diferenciar acento ou maiúsculas), em qualquer ordem. Colunas extras são ignoradas.',
  'Se uma coluna obrigatória faltar, a aba inteira é ignorada e o problema aparece no relatório de dados.',
  'Linhas totalmente vazias são ignoradas.',
  'Listas numa célula: separe os itens por vírgula ou ponto e vírgula (ex.: tDCS, rTMS).',
  'Opções fixas aceitam o código ou o nome em português, sem diferenciar acento/maiúsculas (ex.: "Acadêmico/Público"). Modalidades aceitam também apelidos (ETCC = tDCS, EMTr = rTMS, tVNS = taVNS).',
  'Sim/Não: aceita Sim, Não, S, N, true, false, 1 ou 0.',
  'Números aceitam vírgula decimal (-8,05).',
  'codigo_ibge vazio: o sistema descobre pelo município + UF. Município não encontrado: o centro é descartado e o motivo vai para o relatório.',
  'latitude e longitude vazias: o centro aparece nas listas e contagens, mas sem ponto no mapa.',
  'atualizado_em vazio: vale a data da última edição da planilha.',
  'Cada id deve ser único e estável. Equipamentos, serviços e vínculos precisam apontar para ids existentes em Centros e Profissionais; o que apontar para um centro descartado também é descartado.',
];

function addLeiaMe(workbook: ExcelJS.Workbook): void {
  const sheet = workbook.addWorksheet(LEIA_ME_SHEET);
  sheet.getColumn(1).width = 28;
  sheet.getColumn(2).width = 14;
  sheet.getColumn(3).width = 90;

  const title = sheet.addRow(['Planilha de dados da Rede NAPeN']);
  title.font = { bold: true, size: 14 };
  sheet.addRow([
    'Edite os dados nas abas abaixo. O dashboard lê esta planilha e se atualiza sozinho.',
  ]);
  sheet.addRow([]);
  sheet.addRow(['Regras gerais']).font = { bold: true };
  for (const rule of RULES) sheet.addRow([`• ${rule}`]);

  for (const spec of SHEET_TABS) {
    sheet.addRow([]);
    sheet.addRow([`Aba ${spec.sheetName}`]).font = { bold: true };
    const header = sheet.addRow(['Coluna', 'Obrigatória', 'Como preencher']);
    header.font = { bold: true };
    for (const column of spec.columns) {
      sheet.addRow([column.name, column.required ? 'Sim' : 'Não', column.hint]);
    }
  }
}

/** Gera o workbook (em memória) com as 5 abas preenchidas pelo dataset + LEIA-ME. */
export function buildTemplateWorkbook(dataset: NapenDataset): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Dashboard NAPeN';
  const tabs = datasetToRows(dataset);

  SHEET_TABS.forEach((spec, tabIndex) => {
    const data = tabs[tabIndex];
    const sheet = workbook.addWorksheet(spec.sheetName, {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    const header = sheet.addRow(spec.columns.map((c) => c.name));
    header.font = { bold: true };

    spec.columns.forEach((column, i) => {
      sheet.getColumn(i + 1).width = Math.max(14, Math.min(40, column.name.length + 6));
    });

    for (const row of data?.rows ?? []) {
      sheet.addRow(row.cells.map((cell) => (cell === '' ? null : cell)));
    }

    spec.columns.forEach((column, i) => {
      if (!column.options) return;
      const formula = `"${column.options.join(',')}"`;
      for (let rowNumber = 2; rowNumber <= VALIDATION_LAST_ROW; rowNumber++) {
        sheet.getCell(rowNumber, i + 1).dataValidation = {
          type: 'list',
          allowBlank: !column.required,
          formulae: [formula],
          // "warning": valores válidos por apelido/código continuam aceitos pelo parser.
          errorStyle: 'warning',
          showErrorMessage: true,
          errorTitle: 'Valor fora da lista',
          error: 'O sistema só reconhece os valores da lista (ou seus códigos). Deseja manter?',
        };
      }
    });
  });

  addLeiaMe(workbook);
  return workbook;
}

/** Lê as abas do modelo de um workbook como a API do Sheets entregaria (texto de cada célula). */
export function workbookToTabs(workbook: ExcelJS.Workbook): SheetTab[] {
  const tabs: SheetTab[] = [];
  for (const name of SHEET_NAMES) {
    const sheet = workbook.getWorksheet(name);
    if (!sheet) continue;
    const width = sheet.getRow(1).cellCount;
    const cellsOf = (rowNumber: number): string[] =>
      Array.from({ length: width }, (_, i) => sheet.getCell(rowNumber, i + 1).text);

    const rows: SheetTab['rows'] = [];
    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      rows.push({ rowNumber, cells: cellsOf(rowNumber) });
    }
    tabs.push({ name, header: cellsOf(1), rows });
  }
  return tabs;
}
