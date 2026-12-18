import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentPropsWithRef } from 'react';
import { cn } from '@/lib/cn';

const heading = cva('font-semibold tracking-[-0.02em] text-balance', {
  variants: {
    size: {
      display: 'text-[32px] leading-tight lg:text-[36px]',
      title: 'text-[24px] leading-tight lg:text-[30px]',
      section: 'text-[18px] leading-snug',
    },
    tone: { default: 'text-fg', danger: 'text-danger', success: 'text-success' },
    align: { start: 'text-start', center: 'text-center' },
  },
  defaultVariants: { size: 'title', tone: 'default', align: 'center' },
});

interface Props extends ComponentPropsWithRef<'h1'>, VariantProps<typeof heading> {
  as?: 'h1' | 'h2' | 'h3';
}

/** `as` sets the document level, `size` sets how it looks. They are separate on purpose. */
export function Heading({ as: Tag = 'h1', size, tone, align, className, ...rest }: Props) {
  return <Tag className={cn(heading({ size, tone, align }), className)} {...rest} />;
}
