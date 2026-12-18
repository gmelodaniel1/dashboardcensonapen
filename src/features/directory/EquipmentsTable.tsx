'use client';

/* eslint-disable react/display-name -- `header` e `cell` do TanStack Table são funções de renderização, não componentes nomeados */

import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';

import { Badge } from '@/components/ui/badge';
import type { EquipmentRowDTO } from '@/domain/schemas/dtos';
import {
  ANVISA_STATUS_LABELS,
  EQUIPMENT_PURPOSE_LABELS,
  MODALITY_LABELS,
} from '@/domain/taxonomy/labels';
import { formatNumber } from '@/lib/format';

import { DataTable } from './DataTable';
import { SortHeader } from './SortHeader';
import type { SortState } from './sort';

interface EquipmentsTableProps {
  items: readonly EquipmentRowDTO[];
  sort: SortState;
  onSort: (sort: string) => void;
  onOpenCenter: (id: string) => void;
}

export function EquipmentsTable({ items, sort, onSort, onOpenCenter }: EquipmentsTableProps) {
  const columns = useMemo<ColumnDef<EquipmentRowDTO>[]>(() => {
    const header = (label: string, sortKey?: string) => () => (
      <SortHeader
        tab="equipments"
        label={label}
        sort={sort}
        onSort={onSort}
        {...(sortKey ? { sortKey } : {})}
      />
    );
    return [
      {
        id: 'name',
        header: header('Equipamento', 'name'),
        cell: ({ row }) => <span className="font-medium text-navy-950">{row.original.name}</span>,
      },
      {
        id: 'manufacturer',
        header: header('Fabricante', 'manufacturer'),
        cell: ({ row }) => row.original.manufacturer,
      },
      {
        id: 'modalities',
        header: header('Modalidades'),
        cell: ({ row }) => (
          <span className="flex flex-wrap gap-1">
            {row.original.modalities.map((m) => (
              <Badge key={m} variant="outline">
                {MODALITY_LABELS[m]}
              </Badge>
            ))}
          </span>
        ),
      },
      {
        id: 'units',
        header: header('Qtd', 'units'),
        cell: ({ row }) =>
          row.original.quantity === 0 ? (
            <Badge variant="secondary">Indisponível</Badge>
          ) : (
            <span className="tabular-nums">{formatNumber(row.original.quantity)}</span>
          ),
      },
      {
        id: 'anvisa',
        header: header('ANVISA'),
        cell: ({ row }) => (
          <Badge variant="secondary">{ANVISA_STATUS_LABELS[row.original.anvisaStatus]}</Badge>
        ),
      },
      {
        id: 'purposes',
        header: header('Finalidade'),
        cell: ({ row }) => row.original.purposes.map((p) => EQUIPMENT_PURPOSE_LABELS[p]).join(', '),
      },
      {
        id: 'center',
        header: header('Centro', 'state'),
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onOpenCenter(row.original.center.id)}
            className="text-left text-navy-800 underline-offset-2 hover:underline"
          >
            {row.original.center.name}
          </button>
        ),
      },
    ];
  }, [sort, onSort, onOpenCenter]);

  return (
    <DataTable
      caption="Equipamentos da rede"
      data={items}
      columns={columns}
      getRowId={(e) => e.id}
    />
  );
}
