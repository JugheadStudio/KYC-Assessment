'use client';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { getPickedDemoFlags, setPickedDemoFlags } from '@/lib/demoFlags';

const SCENARIOS = [
  { flag: 'blurry', label: 'Blurry photo' },
  { flag: 'expired', label: 'Expired ID' },
  { flag: 'uploadfail', label: 'Upload fails' },
  { flag: 'nomatch', label: 'Face mismatch' },
  { flag: 'reject', label: 'Rejected result' },
  { flag: 'slow', label: 'Slow processing' },
] as const;

/**
 * Reviewer aid: switch on mock failure scenarios without editing the URL.
 * Each one fires once, so retrying after it succeeds. Held in memory, so a
 * reload clears them.
 */
export function DemoScenarios() {
  const [active, setActive] = useState<string[]>(() => getPickedDemoFlags());
  const toggle = (flag: string) => {
    const next = active.includes(flag) ? active.filter((f) => f !== flag) : [...active, flag];
    setActive(next);
    setPickedDemoFlags(next);
  };
  return (
    <details className="w-full text-center text-[13px] text-muted">
      <summary className="cursor-pointer select-none">Demo scenarios</summary>
      <p className="mt-2">Pick failures to try. Each happens once, then a retry works.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {SCENARIOS.map(({ flag, label }) => (
          <button
            key={flag}
            type="button"
            aria-pressed={active.includes(flag)}
            onClick={() => toggle(flag)}
            className={cn('rounded-full border px-3 py-1.5', active.includes(flag) ? 'border-accent bg-accent/15 text-accent' : 'border-line')}
          >
            {label}
          </button>
        ))}
      </div>
    </details>
  );
}
