'use client';

/* eslint-disable react/display-name -- `header` e `cell` do TanStack Table são funções de renderização, não componentes nomeados */

import type { ColumnDef } from '@tanstack/react-table';
import { ExternalLink } from 'lucide-react';
import { useMemo } from 'react';

import type { ProfessionalRowDTO } from '@/domain/schemas/dtos';

import { DataTable } from './DataTable';
import { SortHeader } from './SortHeader';
import type { SortState } from './sort';

interface ProfessionalsTableProps {
  items: readonly ProfessionalRowDTO[];
  sort: SortState;
  onSort: (sort: string) => void;
  onOpenCenter: (id: string) => void;
}

/** Link externo seguro (nova aba, sem `opener`). */
function ExternalIconLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="inline-flex items-center gap-1 text-xs text-navy-800 underline-offset-2 hover:underline"
    >
      {children}
      <ExternalLink className="size-3" aria-hidden="true" />
    </a>
  );
}

export function ProfessionalsTable({ items, sort, onSort, onOpenCenter }: ProfessionalsTableProps) {
  const columns = useMemo<ColumnDef<ProfessionalRowDTO>[]>(() => {
    const header = (label: string, sortKey?: string) => () => (
      <SortHeader
        tab="professionals"
        label={label}
        sort={sort}
        onSort={onSort}
        {...(sortKey ? { sortKey } : {})}
      />
    );
    return [
      {
        id: 'name',
        header: header('Nome', 'name'),
        cell: ({ row }) => (
          <span className="font-medium text-navy-950">{row.original.fullName}</span>
        ),
      },
      { id: 'title', header: header('Titulação'), cell: ({ row }) => row.original.title },
      {
        id: 'profession',
        header: header('Profissão', 'profession'),
        cell: ({ row }) => row.original.profession,
      },
      {
        id: 'centers',
        header: header('Centros', 'centers'),
        cell: ({ row }) => (
          <span className="flex flex-wrap gap-1">
            {row.original.centers.map((center) => (
              <button
                key={center.id}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenCenter(center.id);
                }}
                className="rounded-full bg-navy-950/8 px-2 py-0.5 text-left text-xs text-navy-950 hover:bg-navy-950/15"
              >
                {`${center.name} — ${center.role}`}
              </button>
            ))}
          </span>
        ),
      },
      {
        id: 'links',
        header: header('Lattes / ORCID'),
        cell: ({ row }) => {
          const { lattesUrl, orcid, fullName } = row.original;
          return (
            <span className="flex flex-wrap gap-3">
              {lattesUrl && (
                <ExternalIconLink href={lattesUrl} label={`Currículo Lattes de ${fullName}`}>
                  Lattes
                </ExternalIconLink>
              )}
              {orcid && (
                <ExternalIconLink
                  href={`https://orcid.org/${orcid}`}
                  label={`ORCID de ${fullName}`}
                >
                  ORCID
                </ExternalIconLink>
              )}
            </span>
          );
        },
      },
    ];
  }, [sort, onSort, onOpenCenter]);

  return (
    <DataTable
      caption="Pesquisadores e clínicos da rede"
      data={items}
      columns={columns}
      getRowId={(p) => p.id}
    />
  );
}
