import { cn } from '@/lib/cn';

export type Side = 'front' | 'back';

/** Front / Back indicator for ID cards. The current side is highlighted, the other is dimmed. */
export function SideList({ sides, current, done, orientation = 'row' }: { sides: Side[]; current: Side; done: Side[]; orientation?: 'row' | 'column' }) {
  return (
    <ol aria-label="Sides of your ID" className={cn('flex gap-2.5', orientation === 'column' && 'flex-col')}>
      {sides.map((side) => {
        const isCurrent = side === current;
        const isDone = done.includes(side);
        return (
          <li
            key={side}
            aria-current={isCurrent ? 'step' : undefined}
            className={cn(
              'flex flex-1 items-center gap-3 rounded-2xl px-4 py-2.5',
              isCurrent ? 'border-2 border-accent bg-surface' : 'border border-[#23272a]',
            )}
          >
            <span
              aria-hidden="true"
              className={cn('h-5.5 w-8.5 rounded', isCurrent || isDone ? 'border border-accent bg-accent' : 'border border-dashed border-[#5d6468]')}
            />
            <span className={cn('text-[15px] font-semibold capitalize', !isCurrent && !isDone && 'text-[#7f878b]')}>
              {side}
              {isDone && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
