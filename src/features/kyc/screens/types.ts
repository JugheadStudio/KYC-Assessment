import type { KycContext, KycEvent } from '../machine/types';

export interface Chrome {
  /** Opens the switch-device panel. Absent where switching makes no sense. */
  onSwitch?: () => void;
  onHelp: () => void;
}

export interface ScreenProps {
  context: KycContext;
  send: (event: KycEvent) => void;
  chrome: Chrome;
}
