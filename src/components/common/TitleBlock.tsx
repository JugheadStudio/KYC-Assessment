'use client';
import { useEffect, useRef } from 'react';
import { Heading, Text } from '../ui';
import { cn } from '@/lib/cn';

interface Props {
  title: string;
  subtitle?: string;
  tone?: 'default' | 'danger' | 'success';
  /** Alignment on phones. Larger screens read better left-aligned next to the camera. */
  align?: 'start' | 'center';
  desktopAlign?: 'start' | 'center';
  className?: string;
}

/**
 * Screen title. It takes focus when the screen appears so keyboard and
 * screen-reader users land on the new content instead of the old button.
 */
export function TitleBlock({ title, subtitle, tone = 'default', align = 'center', desktopAlign = 'start', className }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [title]);
  return (
    <div className={cn('flex flex-col gap-2', align === 'center' ? 'items-center' : 'items-start', desktopAlign === 'center' ? 'lg:items-center' : 'lg:items-start', className)}>
      <Heading ref={ref} tabIndex={-1} tone={tone} align={align} className={desktopAlign === 'center' ? 'lg:text-center' : 'lg:text-start'}>
        {title}
      </Heading>
      {subtitle && (
        <Text size="lg" align={align} className={cn('text-balance', desktopAlign === 'center' ? 'lg:text-center' : 'lg:text-start')}>
          {subtitle}
        </Text>
      )}
    </div>
  );
}
