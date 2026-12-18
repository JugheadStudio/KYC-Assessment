import type { LucideIcon } from 'lucide-react';
import type { SVGProps } from 'react';
import { cn } from '@/lib/cn';

interface IconProps {
  icon: LucideIcon;
  size?: number;
  className?: string;
  strokeWidth?: number;
}

/** Decorative icon. Meaning must come from text next to it or from an aria-label on its button. */
export function Icon({ icon: Glyph, size = 22, className, strokeWidth = 2 }: IconProps) {
  return <Glyph aria-hidden="true" size={size} strokeWidth={strokeWidth} className={cn('shrink-0', className)} />;
}

/** A plain question mark, no circle. */
export function QuestionMarkIcon({ size = 28, ...rest }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...rest}>
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  );
}
