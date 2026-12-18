'use client';

import { Minus, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/** Botões + / − do nível Estado (além de arrastar e do gesto de pinça). */
export function ZoomControls({ onZoomIn, onZoomOut }: ZoomControlsProps) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-1 shadow-sm">
      <Button variant="ghost" size="icon" aria-label="Aproximar" onClick={onZoomIn}>
        <Plus aria-hidden="true" />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Afastar" onClick={onZoomOut}>
        <Minus aria-hidden="true" />
      </Button>
    </div>
  );
}
