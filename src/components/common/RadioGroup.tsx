'use client';
import type { KeyboardEvent, ReactNode } from 'react';

interface Props {
  label: string;
  className?: string;
  children: ReactNode;
}

const ARROW_STEP: Record<string, 1 | -1> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/**
 * A group of `role="radio"` options. Arrow keys move to the next or previous
 * option and select it, as keyboard users expect from radio buttons.
 */
export function RadioGroup({ label, className, children }: Props) {
  const moveWithArrowKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = ARROW_STEP[event.key];
    if (!step) return;
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'));
    const current = options.indexOf(document.activeElement as HTMLElement);
    if (current === -1) return;
    event.preventDefault();
    const next = options[(current + step + options.length) % options.length];
    next?.focus();
    next?.click();
  };

  return (
    <div role="radiogroup" aria-label={label} onKeyDown={moveWithArrowKeys} className={className}>
      {children}
    </div>
  );
}
