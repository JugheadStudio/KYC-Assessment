'use client';
import { Loader } from 'lucide-react';
import { Button, Icon, Text } from '@/components/ui';
import { TitleBlock } from '@/components/common';
import { QrCode } from '@/features/kyc/components';
import { CenteredScreen } from '@/components/layout';
import type { ScreenProps } from './types';

const STEPS = ['Open your phone’s camera', 'Point it at the code', 'Tap the link and follow the steps'];

/** Desktop: scan to continue on a phone. */
export function QrScreen({ context, send, chrome, failed }: ScreenProps & { failed: boolean }) {
  return (
    <CenteredScreen width="lg" onBack={() => send({ type: 'BACK' })} onHelp={chrome.onHelp}>
      <TitleBlock title="Scan with your phone" subtitle="Point your phone’s camera at the code" desktopAlign="center" />
      <div className="flex w-full flex-col items-center gap-8 lg:flex-row lg:justify-center lg:gap-14">
        <QrCode value={context.handoffLink} />
        <div className="flex w-full max-w-95 flex-col gap-5">
          <ol className="flex flex-col gap-4">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-center gap-4 text-lg">
                <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-[#252a2d] font-semibold">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          {failed ? (
            <div className="flex flex-col gap-3">
              <Text role="alert" tone="danger">We couldn’t create your code. Check your connection.</Text>
              <Button variant="secondary" onClick={() => send({ type: 'RETRY' })}>Try again</Button>
            </div>
          ) : (
            <Text role="status" tone="default" className="flex items-center gap-3 rounded-2xl bg-surface-info px-4 py-3.5 text-[#cde9fb]">
              <Icon icon={Loader} size={18} className="animate-spin" />
              Waiting for your phone…
            </Text>
          )}
          <Button variant="secondary" onClick={() => send({ type: 'USE_THIS_DEVICE' })}>
            Use this computer instead
          </Button>
        </div>
      </div>
    </CenteredScreen>
  );
}
