import { cn } from '@/lib/cn';

/** Placeholder artwork for the camera view and the review cards. Not a real document. */
export function IdCardArt({ side = 'front', className, blurred }: { side?: 'front' | 'back'; className?: string; blurred?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 63" className={cn('block h-auto w-full rounded-lg', blurred && 'blur-[3px]', className)}>
      {side === 'front' ? (
        <>
          <rect width="100" height="63" rx="5" fill="#EDEFF8" />
          <rect x="7" y="7" width="34" height="4" rx="2" fill="#38406B" />
          <rect x="7" y="17" width="26" height="33" rx="3" fill="#C3C8E4" />
          <circle cx="20" cy="29" r="6" fill="#666D99" />
          <path d="M10 50c1-16 19-16 20 0z" fill="#666D99" />
          <path d="M40 21h34M40 30h24M40 39h38M7 56h84" stroke="#5B6178" strokeWidth="3" strokeLinecap="round" />
          <rect x="80" y="8" width="13" height="10" rx="2" fill="#D9AE52" />
        </>
      ) : (
        <>
          <rect width="100" height="63" rx="5" fill="#EDEFF8" />
          <rect y="8" width="100" height="10" fill="#4A5068" />
          <path d="M8 28h38M8 35h30M8 42h34" stroke="#5B6178" strokeWidth="3" strokeLinecap="round" />
          <g fill="#2A2F45">{Array.from({ length: 30 }, (_, i) => <rect key={i} x={8 + i * 2.8} y="48" width={i % 3 === 0 ? 1.8 : 1} height="9" />)}</g>
        </>
      )}
    </svg>
  );
}

export function PassportArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 70" className={cn('block h-auto w-full rounded-lg', className)}>
      <rect width="100" height="70" rx="5" fill="#EDEFF8" />
      <rect x="8" y="9" width="28" height="36" rx="3" fill="#C3C8E4" />
      <circle cx="22" cy="23" r="6.5" fill="#666D99" />
      <path d="M11 45c1-17 21-17 22 0z" fill="#666D99" />
      <path d="M44 14h40M44 23h30M44 32h38M44 41h26" stroke="#5B6178" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 55h84M8 62h84" stroke="#8C92AE" strokeWidth="2.4" strokeDasharray="2 1.2" />
    </svg>
  );
}

/** Head and shoulders, used when there is no live camera image. */
export function PortraitArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 240 310" className={cn('block h-full w-full', className)} preserveAspectRatio="xMidYMax slice">
      <circle cx="120" cy="140" r="42" fill="#5F686D" />
      <path d="M40 310c4-62 40-80 80-80s76 18 80 80z" fill="#5F686D" />
    </svg>
  );
}
