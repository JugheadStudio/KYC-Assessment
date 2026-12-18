import { Check } from 'lucide-react';
import { LIVENESS_TURN_MS } from '@/features/kyc/machine/constants';
import { Icon } from '@/components/ui';

type Dir = 'left' | 'right';
type Phase = 'turning' | 'done' | 'waiting';

/**
 * Oval around the face. While turning, a ring fills in blue and eases to green.
 * This is a mock: the timing comes from the machine, not from face tracking.
 */
export function LivenessRing({ dir, phase }: { dir: Dir; phase: Phase }) {
  const len = 700;
  const stroke = phase === 'done' ? '#5ee6b0' : '#6cc4ff';
  return (
    <div className="relative flex aspect-[240/310] h-[88%] items-center justify-center">
      <svg aria-hidden="true" viewBox="0 0 240 310" className="absolute inset-0 size-full overflow-visible">
        <ellipse cx="120" cy="155" rx="112" ry="147" fill="none" stroke="#2c3134" strokeWidth="6" />
        {phase !== 'waiting' && (
          <ellipse
            cx="120"
            cy="155"
            rx="112"
            ry="147"
            fill="none"
            stroke={stroke}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={len}
            strokeDashoffset={phase === 'done' ? 0 : len}
            pathLength={len}
            style={phase === 'turning' ? { animation: `kyc-ring ${LIVENESS_TURN_MS}ms ease-in-out forwards`, ['--ring-len' as string]: len, transformOrigin: 'center', transform: dir === 'left' ? 'none' : 'scaleX(-1)' } : { transformOrigin: 'center', transform: dir === 'left' ? 'none' : 'scaleX(-1)' }}
          />
        )}
      </svg>
      {phase === 'done' && (
        <span className="flex size-14 items-center justify-center rounded-full bg-success text-on-accent">
          <Icon icon={Check} size={30} strokeWidth={3.2} />
        </span>
      )}
    </div>
  );
}
