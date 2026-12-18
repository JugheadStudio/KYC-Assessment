import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const chip = cva('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold', {
  variants: {
    tone: {
      success: 'bg-surface-success text-success',
      info: 'bg-surface-info text-accent',
      danger: 'bg-surface-error text-danger',
      neutral: 'bg-surface text-muted border border-line',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export function Chip({ tone, className, ...rest }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof chip>) {
  return <span className={cn(chip({ tone }), className)} {...rest} />;
}
