'use client';

import { ChevronDown, Download } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { DirectoryTab } from '@/domain/schemas/filters';
import { buildExportUrl, type ExportFormat } from '@/lib/export-url';
import { useDashboardFilters, useDirectoryState } from '@/lib/url-state';

const TAB_NAMES: Record<DirectoryTab, string> = {
  centers: 'Centros',
  professionals: 'Pesquisadores & Clínicos',
  equipments: 'Equipamentos',
};

const FORMATS: readonly { format: ExportFormat; label: string }[] = [
  { format: 'csv', label: 'CSV' },
  { format: 'json', label: 'JSON' },
];

interface ExportMenuProps {
  forceTab?: DirectoryTab;
}

/**
 * Exporta a aba ativa (ou `forceTab`) com os filtros atuais. Cada item é um link (`<a href download>`)
 * para `/api/v1/export?...`: o navegador baixa direto, sem `fetch` no cliente.
 */
export function ExportMenu({ forceTab }: ExportMenuProps = {}) {
  const { filters } = useDashboardFilters();
  const { tab } = useDirectoryState();
  const activeTab = forceTab ?? tab;
  const menuLabel =
    forceTab === 'centers'
      ? 'Serviços listados (filtrados)'
      : `Aba atual: ${TAB_NAMES[activeTab]}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="border-border bg-white text-ink hover:bg-paper-alt"
        >
          <Download aria-hidden="true" />
          Exportar
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{menuLabel}</DropdownMenuLabel>
        {FORMATS.map(({ format, label }) => (
          <DropdownMenuItem key={format} asChild>
            <a href={buildExportUrl(filters, activeTab, format)} download>
              {forceTab !== undefined
                ? `${label} (${forceTab === 'centers' ? 'Serviços listados' : `aba ${TAB_NAMES[activeTab]}`})`
                : `${label} da aba atual (${TAB_NAMES[activeTab]})`}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
