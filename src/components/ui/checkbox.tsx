'use client';

import { useEffect, useRef, type ComponentProps } from 'react';

import { cn } from '@/lib/cn';

interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type'> {
  /** Estado misto (ex.: só parte das condições de um grupo está marcada). */
  indeterminate?: boolean;
}

/** Checkbox nativo (teclado e leitores de tela de graça), com suporte a `indeterminate`. */
export function Checkbox({ className, indeterminate = false, ...props }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      className={cn(
        'size-4 shrink-0 cursor-pointer accent-navy-800 disabled:cursor-not-allowed disabled:opacity-40',
        className,
      )}
      {...props}
    />
  );
}
