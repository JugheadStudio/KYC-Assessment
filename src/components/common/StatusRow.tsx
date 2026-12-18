import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon, Spinner, Text, VisuallyHidden } from '../ui';

export type RowState = 'done' | 'now' | 'todo';

/** One line of a progress list: done, in progress, or still to come. */
export function StatusRow({ state, title, detail }: { state: RowState; title: string; detail?: string }) {
  return (
    <li className="flex items-center gap-4" aria-current={state === 'now' ? 'step' : undefined}>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-full',
          state === 'done' && 'bg-surface-success text-success',
          state === 'now' && 'bg-surface-info text-accent',
          state === 'todo' && 'bg-[#252a2d]',
        )}
      >
        {state === 'done' && <Icon icon={Check} size={18} strokeWidth={3} />}
        {state === 'now' && <Spinner className="size-4" />}
      </span>
      <span className="flex flex-col">
        <span className={cn('text-[17px] font-semibold', state === 'todo' && 'text-muted')}>{title}</span>
        {detail && <Text size="sm">{detail}</Text>}
      </span>
      <VisuallyHidden>{state === 'done' ? 'Done' : state === 'now' ? 'In progress' : 'Waiting'}</VisuallyHidden>
    </li>
  );
}
