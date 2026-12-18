import type { z } from 'zod';

import {
  Center,
  CenterAffiliation,
  Equipment,
  type NapenDataset,
  Professional,
  ServiceOffering,
} from '@/domain/schemas/entities';
import type { UF } from '@/domain/schemas/enums';
import { normalizeText } from '@/domain/text';
import {
  type DatasetIssue,
  type DatasetIssueCode,
  validateDataset,
} from '@/domain/validate-dataset';
import type { MunicipalityResolver } from '@/server/reference/municipios';

import type { SheetTab } from './ISheetSource';
import { type ColumnSpec, SHEET_TABS, type TabKey, type TabSpec } from './sheet-template';

// SPEC §16A.3 (D25): 1) cada linha → células → schema Zod; falha = INVALID_CELL e a linha sai;
// 2) integridade (§4.1) em CASCATA sobre o que sobrou; 3) o resultado satisfaz §4.1.

export interface RowsToDatasetOptions {
  /** Data da última edição da planilha: valor de `atualizado_em` quando a célula está vazia. */
  modifiedAt?: string;
  /** Injetável para testar o limite de `ano_adesao`. */
  now?: Date;
}

export interface RowsToDatasetResult {
  dataset: NapenDataset;
  issues: DatasetIssue[];
}

type Row = Record<string, unknown>;
interface ParsedRow {
  rowNumber: number;
  value: unknown;
}

const SCHEMAS: Record<TabKey, z.ZodType> = {
  centers: Center,
  professionals: Professional,
  affiliations: CenterAffiliation,
  equipments: Equipment,
  services: ServiceOffering,
};

const normalizeHeader = (header: string): string => normalizeText(header);

function setPath(target: Row, path: readonly string[], value: unknown): void {
  let cursor = target;
  path.forEach((key, index) => {
    if (index === path.length - 1) {
      cursor[key] = value;
      return;
    }
    const next = cursor[key];
    if (typeof next === 'object' && next !== null) {
      cursor = next as Row;
    } else {
      const created: Row = {};
      cursor[key] = created;
      cursor = created;
    }
  });
}

function getPath(source: unknown, path: readonly string[]): unknown {
  return path.reduce<unknown>(
    (cursor, key) =>
      typeof cursor === 'object' && cursor !== null ? (cursor as Row)[key] : undefined,
    source,
  );
}

/** Coluna cujo caminho é prefixo do caminho do erro do Zod (`['contact','email']` → `email`). */
function columnForZodPath(
  columns: readonly ColumnSpec[],
  path: readonly PropertyKey[],
): string | undefined {
  return columns.find((c) => c.path.every((segment, i) => path[i] === segment))?.name;
}

export function rowsToDataset(
  tabs: readonly SheetTab[],
  resolveMunicipality: MunicipalityResolver,
  options: RowsToDatasetOptions = {},
): RowsToDatasetResult {
  const now = options.now ?? new Date();
  const modifiedAt = options.modifiedAt ?? now.toISOString();
  const issues: DatasetIssue[] = [];
  /** `entidade:id` → linha na planilha, para localizar os descartes em cascata. */
  const rowOf = new Map<string, { sheet: string; row: number }>();

  const parsed = {} as Record<TabKey, unknown[]>;
  for (const spec of SHEET_TABS) {
    parsed[spec.key] = parseTab(spec);
  }

  function parseTab(spec: TabSpec): unknown[] {
    const tab = tabs.find((t) => normalizeText(t.name) === normalizeText(spec.sheetName));
    if (!tab) {
      issues.push({
        code: 'MISSING_COLUMN',
        entity: spec.entity,
        sheet: spec.sheetName,
        detail: `aba "${spec.sheetName}" não encontrada na planilha`,
      });
      return [];
    }

    const columnIndex = new Map<string, number>();
    tab.header.forEach((h, i) => {
      const key = normalizeHeader(h);
      if (key !== '' && !columnIndex.has(key)) columnIndex.set(key, i);
    });

    const missing = spec.columns.filter(
      (c) => c.required && !columnIndex.has(normalizeHeader(c.name)),
    );
    if (missing.length > 0) {
      for (const c of missing) {
        issues.push({
          code: 'MISSING_COLUMN',
          entity: spec.entity,
          sheet: spec.sheetName,
          sheetRow: 1,
          column: c.name,
          detail: `coluna obrigatória "${c.name}" ausente na aba "${spec.sheetName}"; a aba inteira foi ignorada`,
        });
      }
      return [];
    }

    const seen = new Set<string>();
    const result: unknown[] = [];

    for (const row of tab.rows) {
      if (row.cells.every((cell) => cell.trim() === '')) continue;

      const parsedRow = parseRow(spec, columnIndex, row.cells, row.rowNumber);
      if (!parsedRow) continue;

      const key = keyOf(spec.key, parsedRow.value);
      if (seen.has(key)) {
        const code: DatasetIssueCode =
          spec.key === 'affiliations' ? 'DUPLICATE_AFFILIATION' : 'DUPLICATE_ID';
        issues.push({
          code,
          entity: spec.entity,
          id: key,
          sheet: spec.sheetName,
          sheetRow: row.rowNumber,
          detail: `${spec.key === 'affiliations' ? 'vínculo' : 'id'} duplicado "${key}": a linha repetida foi ignorada`,
        });
        continue;
      }
      seen.add(key);
      rowOf.set(`${spec.entity}:${key}`, { sheet: spec.sheetName, row: row.rowNumber });
      result.push(parsedRow.value);
    }
    return result;
  }

  function parseRow(
    spec: TabSpec,
    columnIndex: ReadonlyMap<string, number>,
    cells: readonly string[],
    rowNumber: number,
  ): ParsedRow | undefined {
    const object: Row = {};
    const rowIssues: DatasetIssue[] = [];
    const idIndex = columnIndex.get('id');
    const rowId = idIndex === undefined ? undefined : cells[idIndex]?.trim() || undefined;

    const reject = (column: string | undefined, code: DatasetIssueCode, detail: string): void => {
      rowIssues.push({
        code,
        entity: spec.entity,
        ...(rowId === undefined ? {} : { id: rowId }),
        sheet: spec.sheetName,
        sheetRow: rowNumber,
        ...(column === undefined ? {} : { column }),
        detail,
      });
    };

    for (const column of spec.columns) {
      const index = columnIndex.get(normalizeHeader(column.name));
      const raw = index === undefined ? '' : (cells[index] ?? '');
      if (raw.trim() === '') {
        if (column.required) {
          reject(column.name, 'INVALID_CELL', `"${column.name}" é obrigatória e está vazia`);
        } else if (column.emptyValue !== undefined) {
          setPath(object, column.path, column.emptyValue);
        }
        continue;
      }
      const cell = column.parse(raw);
      if (cell.ok) setPath(object, column.path, cell.value);
      else reject(column.name, 'INVALID_CELL', cell.reason);
    }

    if (spec.key === 'centers' && rowIssues.length === 0) {
      resolveCenterDefaults(object, reject);
    }

    if (rowIssues.length === 0) {
      const checked = SCHEMAS[spec.key].safeParse(object);
      if (checked.success) return { rowNumber, value: checked.data };
      const reported = new Set<string>();
      for (const zodIssue of checked.error.issues) {
        const column = columnForZodPath(spec.columns, zodIssue.path);
        const signature = `${column ?? ''}|${zodIssue.message}`;
        if (reported.has(signature)) continue;
        reported.add(signature);
        reject(column, 'INVALID_CELL', zodIssue.message);
      }
    }

    issues.push(...rowIssues);
    return undefined;
  }

  function resolveCenterDefaults(
    object: Row,
    reject: (column: string | undefined, code: DatasetIssueCode, detail: string) => void,
  ): void {
    if (getPath(object, ['updatedAt']) === undefined) object['updatedAt'] = modifiedAt;
    if (getPath(object, ['location', 'cityIbgeCode']) !== undefined) return;
    const city = getPath(object, ['location', 'city']);
    const uf = getPath(object, ['location', 'stateCode']);
    const code = resolveMunicipality(String(city), uf as UF);
    if (code === undefined) {
      reject(
        'municipio',
        'MUNICIPALITY_NOT_FOUND',
        `município "${String(city)}" não encontrado em ${String(uf)}; informe o codigo_ibge`,
      );
    } else {
      setPath(object, ['location', 'cityIbgeCode'], code);
    }
  }

  let dataset: NapenDataset = {
    centers: parsed.centers as NapenDataset['centers'],
    professionals: parsed.professionals as NapenDataset['professionals'],
    affiliations: parsed.affiliations as NapenDataset['affiliations'],
    equipments: parsed.equipments as NapenDataset['equipments'],
    services: parsed.services as NapenDataset['services'],
  };

  // Integridade em cascata: descartar um item pode deixar outros pendurados, então repete até estabilizar.
  for (;;) {
    const problems = validateDataset(dataset, now);
    if (problems.length === 0) break;

    const drop = {
      centers: new Set<string>(),
      professionals: new Set<string>(),
      affiliations: new Set<string>(),
      equipments: new Set<string>(),
      services: new Set<string>(),
    };
    for (const problem of problems) {
      drop[problem.entity].add(problem.id ?? '');
      const where =
        problem.id === undefined ? undefined : rowOf.get(`${problem.entity}:${problem.id}`);
      issues.push({
        ...problem,
        ...(where ? { sheet: where.sheet, sheetRow: where.row } : {}),
        detail: `${problem.detail}; o item foi descartado`,
      });
    }
    const before = JSON.stringify(Object.values(dataset).map((list: unknown[]) => list.length));
    dataset = {
      centers: dataset.centers.filter((c) => !drop.centers.has(c.id)),
      professionals: dataset.professionals.filter((p) => !drop.professionals.has(p.id)),
      affiliations: dataset.affiliations.filter(
        (a) => !drop.affiliations.has(`${a.centerId}:${a.professionalId}`),
      ),
      equipments: dataset.equipments.filter((e) => !drop.equipments.has(e.id)),
      services: dataset.services.filter((s) => !drop.services.has(s.id)),
    };
    const after = JSON.stringify(Object.values(dataset).map((list: unknown[]) => list.length));
    /* v8 ignore next -- salvaguarda: toda issue de validateDataset descarta ao menos 1 item */
    if (before === after) break;
  }

  return { dataset, issues };
}

function keyOf(tab: TabKey, value: unknown): string {
  if (tab === 'affiliations') {
    const a = value as CenterAffiliation;
    return `${a.centerId}:${a.professionalId}`;
  }
  return (value as { id: string }).id;
}
