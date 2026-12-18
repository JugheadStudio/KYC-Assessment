import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Spinner } from './Spinner';

const button = cva(
  'inline-flex items-center justify-center gap-2.5 rounded-full font-medium transition-colors select-none disabled:opacity-60 active:scale-[0.99]',
  {
    variants: {
      variant: {
        primary: 'bg-accent text-on-accent hover:brightness-110',
        secondary: 'border border-line-strong text-fg hover:bg-surface',
        ghost: 'text-muted hover:text-fg hover:bg-surface',
        link: 'text-accent hover:underline underline-offset-4 rounded-md',
      },
      size: {
        md: 'min-h-14 px-7 text-[17px]',
        sm: 'min-h-12 px-4 text-[15px]',
      },
      block: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'md', block: true },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof button> {
  /** Shows a spinner and swaps the label. The button stays the same size. */
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
}

export function Button({ variant, size, block, loading, loadingLabel, icon, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={cn(button({ variant, size, block }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <Spinner /> : icon}
      {loading && loadingLabel ? loadingLabel : children}
    </button>
  );
}
