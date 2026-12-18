import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const text = cva('', {
  variants: {
    size: { lg: 'text-[17px] leading-snug', md: 'text-[15px] leading-snug', sm: 'text-[13px] leading-snug' },
    tone: { default: 'text-fg', muted: 'text-muted', danger: 'text-danger', success: 'text-success', accent: 'text-accent' },
    align: { start: 'text-start', center: 'text-center' },
    weight: { normal: 'font-normal', medium: 'font-medium', semibold: 'font-semibold' },
  },
  defaultVariants: { size: 'md', tone: 'muted', align: 'start', weight: 'normal' },
});

interface Props extends HTMLAttributes<HTMLParagraphElement>, VariantProps<typeof text> {
  as?: 'p' | 'span' | 'div';
}

export function Text({ as: Tag = 'p', size, tone, align, weight, className, ...rest }: Props) {
  return <Tag className={cn(text({ size, tone, align, weight }), className)} {...rest} />;
}
