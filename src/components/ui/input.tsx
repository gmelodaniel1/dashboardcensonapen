import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'h-9 w-full rounded-md border border-border bg-card px-3 text-sm text-navy-950 placeholder:text-muted disabled:opacity-50 [&::-webkit-search-cancel-button]:hidden',
        className,
      )}
      {...props}
    />
  );
}
