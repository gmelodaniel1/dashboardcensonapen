import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

import { generateDataset } from '@/server/repositories/mock/generator';
import { buildTemplateWorkbook } from '@/server/repositories/spreadsheet/template-workbook';

// `npm run sheet:template` → out/napen-planilha-modelo.xlsx (SPEC §16A.6).
// Importe o arquivo no Google Sheets (Arquivo → Importar → Fazer upload) para criar a planilha de teste.

const OUTPUT = resolve('out', 'napen-planilha-modelo.xlsx');

await mkdir(resolve('out'), { recursive: true });
await buildTemplateWorkbook(generateDataset({ seed: 2018 })).xlsx.writeFile(OUTPUT);
console.log(`Planilha-modelo gerada em ${OUTPUT}`);
