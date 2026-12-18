import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

// Os badges de pilar usam fundo a 12% de opacidade e o texto na cor cheia (SPEC §14.1).
const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium leading-none whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-navy-800 text-white',
        secondary: 'bg-navy-950/8 text-navy-950',
        outline: 'border border-border text-navy-950',
        pesquisa: 'bg-pillar-pesquisa/12 text-pillar-pesquisa',
        ensino: 'bg-pillar-ensino/12 text-pillar-ensino',
        assistencia: 'bg-pillar-assistencia/12 text-pillar-assistencia',
        extensao: 'bg-pillar-extensao/12 text-pillar-extensao',
        inovacao: 'bg-pillar-inovacao/12 text-pillar-inovacao',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps extends ComponentProps<'span'>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
