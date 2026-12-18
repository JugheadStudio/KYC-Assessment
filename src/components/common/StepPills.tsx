import { cn } from '@/lib/cn';

const STEPS = ['Your ID', 'Selfie', 'Review'] as const;
export type StepIndex = 0 | 1 | 2;

/** Named steps, not "1 of 5". The current one is filled. */
export function StepPills({ current, className }: { current: StepIndex; className?: string }) {
  return (
    <ol aria-label="Progress" className={cn('flex rounded-full border border-line bg-surface p-1 text-sm font-semibold', className)}>
      {STEPS.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? 'step' : undefined}
          className={cn('flex-1 rounded-full py-2.5 text-center', i === current ? 'bg-accent text-on-accent' : i < current ? 'text-success' : 'text-[#cdd2d5]')}
        >
          {i < current && <span className="sr-only">Done: </span>}
          {label}
        </li>
      ))}
    </ol>
  );
}
