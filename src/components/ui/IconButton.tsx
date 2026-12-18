import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

const iconButton = cva('inline-flex size-12 shrink-0 items-center justify-center rounded-full transition-colors', {
  variants: {
    variant: {
      outline: 'border border-line bg-surface hover:border-line-strong',
      ghost: 'text-muted hover:text-fg hover:bg-surface',
    },
  },
  defaultVariants: { variant: 'outline' },
});

interface Props extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof iconButton> {
  /** Required: an icon alone has no accessible name. */
  label: string;
  children: ReactNode;
}

export function IconButton({ variant, label, className, children, type = 'button', ...rest }: Props) {
  return (
    <button type={type} aria-label={label} className={cn(iconButton({ variant }), className)} {...rest}>
      {children}
    </button>
  );
}
