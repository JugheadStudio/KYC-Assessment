import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ScreenHeader } from '../common';
import { AppFrame } from './AppFrame';

interface Props {
  onBack?: () => void;
  onSwitch?: () => void;
  onHelp?: () => void;
  /** Render the header bar. Result screens turn it off. */
  header?: boolean;
  width?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const WIDTH = { sm: 'max-w-115', md: 'max-w-140', lg: 'max-w-205' };

/** Content centred in the viewport. For screens without a camera view. */
export function CenteredScreen({ onBack, onSwitch, onHelp, header = true, width = 'md', children }: Props) {
  return (
    <AppFrame>
      {header && <ScreenHeader onBack={onBack} onSwitch={onSwitch} onHelp={onHelp} />}
      <div className={cn('mx-auto flex w-full flex-1 flex-col items-center justify-center gap-6 py-4 lg:gap-9', WIDTH[width])}>{children}</div>
    </AppFrame>
  );
}
