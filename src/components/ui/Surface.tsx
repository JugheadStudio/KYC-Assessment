import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const surface = cva('rounded-card border', {
  variants: {
    variant: {
      card: 'bg-surface border-line',
      info: 'bg-surface-info border-transparent',
      selected: 'bg-surface-info border-accent border-2',
      outline: 'border-line',
    },
    padding: { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6' },
  },
  defaultVariants: { variant: 'card', padding: 'md' },
});

export function Surface({ variant, padding, className, ...rest }: HTMLAttributes<HTMLDivElement> & VariantProps<typeof surface>) {
  return <div className={cn(surface({ variant, padding }), className)} {...rest} />;
}
