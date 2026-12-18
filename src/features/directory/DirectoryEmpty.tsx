'use client';

import { SearchX } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { DirectoryTab } from '@/domain/schemas/filters';

const MESSAGES: Record<DirectoryTab, string> = {
  centers: 'Nenhum centro encontrado',
  professionals: 'Nenhum pesquisador ou clínico encontrado',
  equipments: 'Nenhum equipamento encontrado',
};

interface DirectoryEmptyProps {
  tab: DirectoryTab;
  onClear: () => void;
}

/** Estado vazio de cada aba, com atalho para limpar os filtros. */
export function DirectoryEmpty({ tab, onClear }: DirectoryEmptyProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-surface px-6 py-10 text-center">
      <SearchX className="size-8 text-muted" aria-hidden="true" />
      <p className="text-sm font-medium text-navy-950">{MESSAGES[tab]}</p>
      <p className="text-xs text-muted">Tente remover algum filtro ou mudar a busca.</p>
      <Button variant="outline" size="sm" onClick={onClear}>
        Limpar filtros
      </Button>
    </div>
  );
}
