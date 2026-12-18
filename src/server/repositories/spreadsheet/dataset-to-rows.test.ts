import { describe, expect, it } from 'vitest';

import { miniDataset } from '../../../../test/fixtures/mini-dataset';
import { resolveMunicipio } from '@/server/reference/municipios';
import { generateDataset } from '@/server/repositories/mock/generator';

import { datasetToRows } from './dataset-to-rows';
import { rowsToDataset } from './rows-to-dataset';
import { SHEET_NAMES, SHEET_TABS } from './sheet-template';

describe('datasetToRows', () => {
  it('gera as 5 abas, na ordem do modelo, com o cabeçalho canônico e linhas a partir da 2', () => {
    const tabs = datasetToRows(miniDataset);
    expect(tabs.map((t) => t.name)).toEqual([...SHEET_NAMES]);
    expect(tabs.map((t) => t.header)).toEqual(SHEET_TABS.map((s) => s.columns.map((c) => c.name)));
    expect(tabs[0]?.rows[0]?.rowNumber).toBe(2);
    expect(tabs[0]?.rows).toHaveLength(miniDataset.centers.length);
  });

  it('usa rótulos pt-BR e Sim/Não, não códigos', () => {
    const [centers, , , equipments, services] = datasetToRows(miniDataset);
    const first = centers?.rows[0]?.cells ?? [];
    const header = centers?.header ?? [];
    expect(first[header.indexOf('tipo')]).toBe('Acadêmico/Público');
    expect(first[header.indexOf('natureza_juridica')]).toBe('Público');
    expect(first[header.indexOf('membro_verificado')]).toBe('Sim');
    expect(first[header.indexOf('pilares')]).toBe('Pesquisa científica, Ensino / Capacitação');
    expect(equipments?.rows[0]?.cells.join('|')).toMatch(/Registrado|Uso em pesquisa|Não/);
    expect(services?.header).toContain('tipos_acesso');
  });

  it('centro sem coordenadas deixa latitude e longitude vazias', () => {
    const centers = datasetToRows(miniDataset)[0];
    const header = centers?.header ?? [];
    const noCoords = centers?.rows.find((r) => r.cells[header.indexOf('id')] === 'c5');
    expect(noCoords?.cells[header.indexOf('latitude')]).toBe('');
    expect(noCoords?.cells[header.indexOf('longitude')]).toBe('');
  });
});

describe('ida e volta com o dataset gerado (seed 2018)', () => {
  it('rowsToDataset(datasetToRows(ds)) = ds, sem issues', () => {
    const ds = generateDataset({ seed: 2018 });
    const result = rowsToDataset(datasetToRows(ds), resolveMunicipio);
    expect(result.issues).toEqual([]);
    const expected = {
      ...ds,
      centers: ds.centers.map(({ publicOnMap: _p, ageGroups: _a, status: _s, ...rest }) => rest),
    };
    expect(result.dataset).toEqual(expected);
  });
});

describe('SHEET_TEMPLATE', () => {
  it('nomes de coluna são únicos dentro de cada aba e todos têm explicação', () => {
    for (const spec of SHEET_TABS) {
      const names = spec.columns.map((c) => c.name);
      expect(new Set(names).size).toBe(names.length);
      expect(spec.columns.every((c) => c.hint.length > 0)).toBe(true);
    }
  });
});
