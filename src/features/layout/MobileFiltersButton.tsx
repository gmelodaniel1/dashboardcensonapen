'use client';

import { SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

interface MobileFiltersButtonProps {
  activeCount: number;
  /** A sidebar de filtros, exibida dentro do painel. */
  children: ReactNode;
}

/** Abaixo de `lg` a sidebar não cabe na tela: vira um painel aberto por este botão. */
export function MobileFiltersButton({ activeCount, children }: MobileFiltersButtonProps) {
  const label =
    activeCount > 0
      ? `Filtros (${activeCount} ${activeCount === 1 ? 'ativo' : 'ativos'})`
      : 'Filtros';

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" aria-label={label}>
          <SlidersHorizontal aria-hidden="true" />
          Filtros
          {activeCount > 0 && (
            <Badge aria-hidden="true" className="ml-1">
              {activeCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>Filtros</SheetTitle>
          <SheetDescription>Refine os centros, profissionais e equipamentos.</SheetDescription>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}
