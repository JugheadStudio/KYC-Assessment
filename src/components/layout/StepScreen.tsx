import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ScreenHeader, StepPills, type StepIndex } from '../common';
import { AppFrame } from './AppFrame';

interface Props {
  step: StepIndex | null;
  onBack?: () => void;
  onSwitch?: () => void;
  onHelp?: () => void;
  /** Title block. Always first on phones. */
  title: ReactNode;
  /** Camera view or artwork. Next to the text on desktop, under the title on phones. */
  media?: ReactNode;
  /** Small helper content under the media (e.g. front/back indicator). */
  aside?: ReactNode;
  /** Buttons. Pinned to the bottom on phones. */
  actions?: ReactNode;
  /** Used when the screen has no media: a single centred column. */
  children?: ReactNode;
}

/**
 * The shared layout of every step screen.
 * Phone:   header, pills, title, media, aside, actions pinned to the bottom.
 * Desktop: header, pills, then media on the left and title / aside / actions on the right.
 */
export function StepScreen({ step, onBack, onSwitch, onHelp, title, media, aside, actions, children }: Props) {
  return (
    <AppFrame>
      <ScreenHeader onBack={onBack} onSwitch={onSwitch} onHelp={onHelp} />
      {step !== null && <StepPills current={step} className="lg:mx-auto lg:w-130" />}
      <div
        className={cn(
          'flex flex-1 flex-col gap-4 md:justify-center md:gap-6 lg:items-center',
          media ? 'lg:flex-row lg:gap-12' : 'lg:mx-auto lg:w-full lg:max-w-130 lg:gap-8',
        )}
      >
        {media && <div className="order-2 lg:order-1 lg:w-170 lg:max-w-[58%] lg:shrink-0">{media}</div>}
        <div className={cn('contents lg:order-2 lg:flex lg:flex-col lg:gap-7', media ? 'lg:w-95' : 'lg:w-full')}>
          <div className="order-1 flex min-h-21 flex-col justify-center lg:order-none lg:min-h-0 lg:items-stretch lg:text-start">{title}</div>
          {children && <div className="order-3 flex flex-1 flex-col items-center justify-center gap-4 md:flex-none lg:order-none">{children}</div>}
          {aside && <div className="order-3 lg:order-none">{aside}</div>}
          {actions && <div className="order-4 mt-auto flex flex-col gap-2.5 md:mt-0 lg:order-none">{actions}</div>}
        </div>
      </div>
    </AppFrame>
  );
}
