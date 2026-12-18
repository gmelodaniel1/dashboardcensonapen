'use client';

import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';
import { Fragment } from 'react';

import { cn } from '@/lib/cn';

interface DataTableProps<T> {
  data: readonly T[];
  /** O `header` de cada coluna devolve o próprio `<th>` (ver `SortHeader`). */
  columns: ColumnDef<T>[];
  getRowId: (row: T) => string;
  caption: string;
  /** Linha clicável (e acessível por teclado: Enter ou espaço). */
  onRowClick?: (row: T) => void;
}

/**
 * Tabela do diretório sobre o TanStack Table (headless). Ordenação e paginação são feitas no
 * SERVIDOR (D15): aqui só se desenha o que a página recebeu. O container rola na horizontal.
 */
export function DataTable<T>({ data, columns, getRowId, caption, onRowClick }: DataTableProps<T>) {
  const table = useReactTable({
    data: data as T[],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId,
    manualSorting: true,
    manualPagination: true,
  });

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <Fragment key={header.id}>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </Fragment>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              tabIndex={onRowClick ? 0 : undefined}
              className={cn(
                'border-t border-border',
                onRowClick && 'cursor-pointer hover:bg-surface focus-visible:bg-surface',
              )}
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              onKeyDown={
                onRowClick
                  ? (event) => {
                      // Só quando o foco está na própria linha (botões/links internos têm o seu comportamento).
                      if (event.target !== event.currentTarget) return;
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onRowClick(row.original);
                      }
                    }
                  : undefined
              }
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-3 py-2 align-top">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
