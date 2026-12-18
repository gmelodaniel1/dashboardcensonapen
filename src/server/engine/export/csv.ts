/** BOM UTF-8: faz o Excel abrir o arquivo com os acentos corretos. */
const BOM = '﻿';
const SEPARATOR = ';';
const NEWLINE = '\r\n';

/** Caracteres que, no início do campo, fazem Excel/Sheets interpretarem o texto como fórmula. */
const FORMULA_TRIGGERS = ['=', '+', '-', '@', '\t', '\r'];

/**
 * Escapa um campo CSV (SPEC §15):
 * 1. proteção contra injeção de fórmula: começa com `=`, `+`, `-`, `@`, tab ou CR → prefixo `'`;
 * 2. campo com `;`, `"` ou quebra de linha vai entre aspas, com `"` duplicado.
 */
export function escapeCsvField(value: string): string {
  const first = value.charAt(0);
  const safe = FORMULA_TRIGGERS.includes(first) ? `'${value}` : value;
  return /[;"\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV completo: BOM + cabeçalho + linhas, separador `;`, todas as linhas terminadas em `\r\n`. */
export function toCsv(headers: readonly string[], rows: readonly (readonly string[])[]): string {
  const line = (cells: readonly string[]): string =>
    cells.map(escapeCsvField).join(SEPARATOR) + NEWLINE;
  return BOM + line(headers) + rows.map(line).join('');
}
