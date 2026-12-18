'use client';

import type { ReactNode } from 'react';

import type {
  CenterSummaryDTO,
  EquipmentRowDTO,
  Paginated,
  ProfessionalRowDTO,
} from '@/domain/schemas/dtos';
import type { DirectoryTab } from '@/domain/schemas/filters';
import { pluralize } from '@/lib/format';
import { useCenterDrawer, useDashboardFilters, useDirectoryState } from '@/lib/url-state';

import { Card, CardContent } from '@/components/ui/card';

import { CentersTable } from './CentersTable';
import { DirectoryEmpty } from './DirectoryEmpty';
import { DIRECTORY_PANEL_ID, DIRECTORY_TAB_ID, DirectoryTabs } from './DirectoryTabs';
import { EquipmentsTable } from './EquipmentsTable';
import { Pagination } from './Pagination';
import { ProfessionalsTable } from './ProfessionalsTable';
import { currentSort } from './sort';

export type DirectoryContent =
  | { tab: 'centers'; data: Paginated<CenterSummaryDTO> }
  | { tab: 'professionals'; data: Paginated<ProfessionalRowDTO> }
  | { tab: 'equipments'; data: Paginated<EquipmentRowDTO> };

type DirectoryPanelProps = DirectoryContent & {
  /** `meta.scopeCounts`: `|C*|`, `|P*|` e `|E*|`, para os contadores das abas. */
  counts: Record<DirectoryTab, number>;
  servicesOnly?: boolean;
  actions?: ReactNode;
};

/** Diretório em abas (ou modo serviços públicos): tabela + paginação ligadas à URL. */
export function DirectoryPanel(props: DirectoryPanelProps) {
  const { counts, servicesOnly = false, actions } = props;
  const { sort: rawSort, setSort, setPage, setPageSize } = useDirectoryState();
  const { open } = useCenterDrawer();
  const { clear } = useDashboardFilters();

  const sort = currentSort(props.tab, rawSort);
  const onSort = (next: string) => void setSort(next);
  const onOpenCenter = (id: string) => void open(id);
  const { data } = props;

  const body =
    data.total === 0 ? (
      <DirectoryEmpty tab={props.tab} onClear={() => void clear()} />
    ) : (
      <>
        {props.tab === 'centers' && (
          <CentersTable
            items={props.data.items}
            sort={sort}
            onSort={onSort}
            onOpenCenter={onOpenCenter}
          />
        )}
        {props.tab === 'professionals' && (
          <ProfessionalsTable
            items={props.data.items}
            sort={sort}
            onSort={onSort}
            onOpenCenter={onOpenCenter}
          />
        )}
        {props.tab === 'equipments' && (
          <EquipmentsTable
            items={props.data.items}
            sort={sort}
            onSort={onSort}
            onOpenCenter={onOpenCenter}
          />
        )}
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          totalPages={data.totalPages}
          onPage={(page) => void setPage(page)}
          onPageSize={(size) => void setPageSize(size)}
        />
      </>
    );

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4">
        {servicesOnly ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-ink">
                  Diretório público de serviços
                </h2>
                <p className="text-xs text-ink-muted">
                  {pluralize(counts.centers, 'serviço com divulgação autorizada', 'serviços com divulgação autorizada')}{' '}
                  · Clique em uma linha para abrir os detalhes.
                </p>
              </div>
              {actions}
            </div>
            <div className="flex flex-col gap-3">{body}</div>
          </>
        ) : (
          <>
            <DirectoryTabs active={props.tab} counts={counts} />
            <div
              id={DIRECTORY_PANEL_ID}
              role="tabpanel"
              aria-labelledby={DIRECTORY_TAB_ID(props.tab)}
              className="flex flex-col gap-3"
            >
              {body}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
