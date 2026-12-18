'use client';

import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface FilterPillPopoverProps {
  id: string;
  label: string;
  /** Título acessível do painel aberto. */
  panelLabel: string;
  /** Visual preenchido em teal (usado na pílula âncora "Todos os Estados" ou ativa primária). */
  emphasis?: 'solid' | 'tinted' | 'outline';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  align?: 'left' | 'right';
  panelClassName?: string;
  children: ReactNode;
}

const EMPHASIS_CLASSES: Record<NonNullable<FilterPillPopoverProps['emphasis']>, string> = {
  solid: 'border-teal bg-teal font-semibold text-white hover:bg-teal-dark',
  tinted: 'border-teal/60 bg-teal/10 font-semibold text-teal-dark hover:bg-teal/15',
  outline: 'border-border bg-white font-medium text-ink hover:border-teal/50 hover:bg-paper-alt/60',
};

export function FilterPillPopover({
  id,
  label,
  panelLabel,
  emphasis = 'outline',
  open,
  onOpenChange,
  align = 'left',
  panelClassName,
  children,
}: FilterPillPopoverProps) {
  const reactId = useId();
  const panelId = `${id}-${reactId}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        onOpenChange(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onOpenChange(!open)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs whitespace-nowrap transition-colors',
          EMPHASIS_CLASSES[emphasis],
        )}
      >
        <span>{label}</span>
        <ChevronDown
          className={cn('size-3.5 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label={panelLabel}
          className={cn(
            'absolute top-full z-40 mt-1.5 w-72 rounded-lg border border-border bg-white p-3 shadow-md',
            align === 'right' ? 'right-0' : 'left-0',
            panelClassName,
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}
