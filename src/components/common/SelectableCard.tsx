import { cva, type VariantProps } from 'class-variance-authority';
import { Check } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Chip, Icon, Text } from '../ui';

const card = cva('w-full border text-start transition-colors', {
  variants: {
    layout: {
      /** Big tile: icon on top, text below. Used for the device choice. */
      stacked: 'flex flex-col gap-3 rounded-[28px] p-6',
      /** Compact row: icon, text, radio. Used for lists. */
      row: 'flex items-center gap-4 rounded-3xl p-4',
    },
    selected: {
      true: 'border-accent bg-surface-info shadow-[inset_0_0_0_1px_var(--accent)]',
      false: 'border-line bg-surface hover:border-line-strong',
    },
  },
  defaultVariants: { layout: 'stacked', selected: false },
});

interface Props extends VariantProps<typeof card> {
  icon: LucideIcon;
  title: string;
  description?: string;
  chip?: string;
  selected: boolean;
  onSelect: () => void;
  className?: string;
}

function Radio({ selected }: { selected: boolean }) {
  return (
    <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full border-2', selected ? 'border-accent bg-accent text-on-accent' : 'border-line-strong')}>
      {selected && <Icon icon={Check} size={16} strokeWidth={3.2} />}
    </span>
  );
}

function IconTile({ icon, selected }: { icon: LucideIcon; selected: boolean }) {
  return (
    <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-2xl', selected ? 'bg-accent text-on-accent' : 'bg-[#252a2d]')}>
      <Icon icon={icon} size={24} />
    </span>
  );
}

/** A radio-style choice. Pass `layout="row"` for lists, the default for big tiles. */
export function SelectableCard({ icon, title, description, chip, selected, onSelect, layout, className }: Props) {
  const text = (
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-xl font-semibold">{title}</span>
      {description && <Text as="span" size="md">{description}</Text>}
    </span>
  );
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className={cn(card({ layout, selected }), className)}>
      {layout === 'row' ? (
        <>
          <IconTile icon={icon} selected={selected} />
          {text}
          <Radio selected={selected} />
        </>
      ) : (
        <>
          <span className="flex items-center justify-between gap-3">
            <IconTile icon={icon} selected={selected} />
            <span className="flex items-center gap-2">
              {chip && <Chip tone="success">{chip}</Chip>}
              <Radio selected={selected} />
            </span>
          </span>
          {text}
        </>
      )}
    </button>
  );
}
