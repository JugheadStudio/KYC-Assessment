'use client';
import { Laptop, Smartphone, Smartphone as Phone } from 'lucide-react';
import { useState } from 'react';
import { Button, Icon } from '@/components/ui';
import { RadioGroup, SelectableCard, TitleBlock } from '@/components/common';
import { CenteredScreen } from '@/components/layout';
import type { ScreenProps } from './types';
import { CodeEntryDialog } from './CodeEntryDialog';

export function DeviceChoiceScreen({ context, send, chrome, codeOpen, codeBusy }: ScreenProps & { codeOpen: boolean; codeBusy: boolean }) {
  const [choice, setChoice] = useState<'phone' | 'here'>('phone');
  return (
    <CenteredScreen width="lg" onBack={() => send({ type: 'BACK' })} onHelp={chrome.onHelp}>
      <TitleBlock title="How would you like to continue?" subtitle="Choose where you’ll take your photos" desktopAlign="center" />
      <RadioGroup label="Where to take your photos" className="grid w-full gap-4 lg:grid-cols-2">
        <SelectableCard
          icon={Smartphone}
          title="Use your phone"
          description="Scan a code and take your photos on your phone. Phone cameras give clearer photos."
          chip="Recommended"
          selected={choice === 'phone'}
          onSelect={() => setChoice('phone')}
        />
        <SelectableCard
          icon={Laptop}
          title="Use this computer"
          description="Take your photos with this computer’s webcam, or upload photos you already have."
          selected={choice === 'here'}
          onSelect={() => setChoice('here')}
        />
      </RadioGroup>
      <div className="flex w-full max-w-95 flex-col items-center gap-2">
        <Button onClick={() => send({ type: choice === 'phone' ? 'USE_PHONE' : 'USE_THIS_DEVICE' })}>Continue</Button>
        <Button variant="link" block={false} onClick={() => send({ type: 'OPEN_CODE_ENTRY' })} icon={<Icon icon={Phone} size={20} />} className="min-h-12 whitespace-nowrap">
          Already on your phone? Continue from mobile
        </Button>
      </div>
      <CodeEntryDialog open={codeOpen} busy={codeBusy} error={context.codeError} send={send} />
    </CenteredScreen>
  );
}
