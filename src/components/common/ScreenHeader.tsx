'use client';
import { ChevronLeft, MonitorSmartphone } from 'lucide-react';
import { Button, Icon, IconButton, QuestionMarkIcon } from '../ui';

interface Props {
  onBack?: () => void;
  onSwitch?: () => void;
  onHelp?: () => void;
}

/**
 * Back on the left, title in the middle, help on the right.
 * "Switch device" is always there but quiet: an icon on phones, a text button on larger screens.
 */
export function ScreenHeader({ onBack, onSwitch, onHelp }: Props) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 lg:h-20">
      <div className="flex min-w-26 lg:min-w-50">
        {onBack && (
          <IconButton label="Back" onClick={onBack}>
            <Icon icon={ChevronLeft} />
          </IconButton>
        )}
      </div>
      <strong className="text-[17px] font-semibold">Identity check</strong>
      <div className="flex min-w-26 items-center justify-end gap-2 lg:min-w-50">
        {onSwitch && (
          <>
            {/* Wrappers (not classes on the buttons) so display utilities never fight the button's own. */}
            <span className="lg:hidden">
              <IconButton label="Switch device" onClick={onSwitch}>
                <Icon icon={MonitorSmartphone} size={24} />
              </IconButton>
            </span>
            <span className="hidden lg:block">
              <Button variant="ghost" size="sm" block={false} onClick={onSwitch} className="whitespace-nowrap" icon={<Icon icon={MonitorSmartphone} size={20} />}>
                Switch device
              </Button>
            </span>
          </>
        )}
        {onHelp && (
          <IconButton label="Help" onClick={onHelp}>
            <QuestionMarkIcon />
          </IconButton>
        )}
      </div>
    </header>
  );
}
