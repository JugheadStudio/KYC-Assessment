import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import { Icon } from '../ui';

const hero = cva('flex size-28 items-center justify-center rounded-full border-2', {
  variants: {
    tone: {
      info: 'border-accent bg-surface-info text-accent',
      success: 'border-success bg-surface-success text-success',
      danger: 'border-danger bg-surface-error text-danger',
    },
  },
  defaultVariants: { tone: 'info' },
});

/** Large round icon that anchors a status screen (allow camera, verified, timed out). */
export function HeroIcon({ icon, tone }: { icon: LucideIcon } & VariantProps<typeof hero>) {
  return (
    <div className={hero({ tone })}>
      <Icon icon={icon} size={52} strokeWidth={1.8} />
    </div>
  );
}
