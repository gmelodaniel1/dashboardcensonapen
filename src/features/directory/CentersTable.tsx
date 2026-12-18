'use client';

/* eslint-disable react/display-name -- `header` e `cell` do TanStack Table são funções de renderização, não componentes nomeados */

import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';

import { Badge } from '@/components/ui/badge';
import type { CenterSummaryDTO } from '@/domain/schemas/dtos';
import type { Pillar } from '@/domain/schemas/enums';
import { CENTER_TYPE_LABELS, MODALITY_LABELS, PILLAR_LABELS } from '@/domain/taxonomy/labels';
import { formatNumber } from '@/lib/format';

import { DataTable } from './DataTable';
import { SortHeader } from './SortHeader';
import type { SortState } from './sort';

const MAX_MODALITIES = 3;

const PILLAR_VARIANT = {
  ASSISTENCIA: 'assistencia',
  PESQUISA: 'pesquisa',
  ENSINO: 'ensino',
  EXTENSAO: 'extensao',
  INOVACAO: 'inovacao',
} as const satisfies Record<Pillar, string>;

interface CentersTableProps {
  items: readonly CenterSummaryDTO[];
  sort: SortState;
  onSort: (sort: string) => void;
  onOpenCenter: (id: string) => void;
}

export function CentersTable({ items, sort, onSort, onOpenCenter }: CentersTableProps) {
  const columns = useMemo<ColumnDef<CenterSummaryDTO>[]>(() => {
    const header = (label: string, sortKey?: string) => () => (
      <SortHeader
        tab="centers"
        label={label}
        sort={sort}
        onSort={onSort}
        {...(sortKey ? { sortKey } : {})}
      />
    );
    return [
      {
        id: 'name',
        header: header('Serviço', 'name'),
        cell: ({ row }) => (
          <>
            <span className="font-medium text-navy-950">{row.original.name}</span>
            {row.original.acronym && (
              <span className="ml-1.5 text-xs text-muted">{row.original.acronym}</span>
            )}
          </>
        ),
      },
      {
        id: 'institution',
        header: header('Instituição'),
        cell: ({ row }) => row.original.institutionName,
      },
      {
        id: 'state',
        header: header('Cidade/UF', 'state'),
        cell: ({ row }) => `${row.original.city}/${row.original.stateCode}`,
      },
      {
        id: 'type',
        header: header('Tipo'),
        cell: ({ row }) => CENTER_TYPE_LABELS[row.original.type],
      },
      {
        id: 'pillars',
        header: header('Pilares'),
        cell: ({ row }) => (
          <span className="flex flex-wrap gap-1">
            {row.original.pillars.map((pillar) => (
              <Badge key={pillar} variant={PILLAR_VARIANT[pillar]}>
                {PILLAR_LABELS[pillar]}
              </Badge>
            ))}
          </span>
        ),
      },
      {
        id: 'modalities',
        header: header('Modalidades'),
        cell: ({ row }) => {
          const all = row.original.modalities;
          const shown = all.slice(0, MAX_MODALITIES);
          const hidden = all.length - shown.length;
          return (
            <span className="flex flex-wrap gap-1">
              {shown.map((m) => (
                <Badge key={m} variant="outline">
                  {MODALITY_LABELS[m]}
                </Badge>
              ))}
              {hidden > 0 && <Badge variant="secondary">{`+${hidden}`}</Badge>}
            </span>
          );
        },
      },
      {
        id: 'professionals',
        header: header('Equipe', 'professionals'),
        cell: ({ row }) => (
          <span className="block text-right font-mono tabular-nums">
            {formatNumber(row.original.professionalsCount)}
          </span>
        ),
      },
      {
        id: 'equipment',
        header: header('Equip.', 'equipment'),
        cell: ({ row }) => (
          <span className="block text-right font-mono tabular-nums">
            {formatNumber(row.original.equipmentUnits)}
          </span>
        ),
      },
    ];
  }, [sort, onSort]);

  return (
    <DataTable
      caption="Centros da rede"
      data={items}
      columns={columns}
      getRowId={(center) => center.id}
      onRowClick={(center) => onOpenCenter(center.id)}
    />
  );
}
