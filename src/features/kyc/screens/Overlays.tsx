'use client';
import { Laptop, LifeBuoy, Smartphone } from 'lucide-react';
import { Button, Heading, Icon, Text } from '@/components/ui';
import { Dialog } from '@/components/common';
import { QrCode } from '@/features/kyc/components';
import { formatClock, useCountdown } from '@/lib/useCountdown';
import { copy } from '../copy';
import type { KycContext, KycEvent } from '../machine/types';

type Send = (e: KycEvent) => void;

export type SwitchPhase = 'closed' | 'menu' | 'qrPreparing' | 'qrReady' | 'qrFailed' | 'codePreparing' | 'codeReady' | 'codeExpired' | 'codeFailed';

/**
 * The "Switch device" panel. A bottom sheet on phones, a popover on desktop.
 * Same panel for the whole flow: choose, then show the QR code (computer) or the code (phone).
 */
export function SwitchDevicePanel({ phase, context, send }: { phase: SwitchPhase; context: KycContext; send: Send }) {
  const close = () => send({ type: 'CLOSE_SWITCH' });
  const secondsLeft = useCountdown(phase === 'codeReady' ? (context.handoffCode?.expiresAt ?? null) : null);
  const onPhone = context.device === 'phone';

  return (
    <Dialog open={phase !== 'closed'} onClose={close} label="Switch device" placement="switch">
      <div className="flex flex-col gap-4">
        {phase === 'menu' && (
          <>
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-info text-accent">
                <Icon icon={onPhone ? Laptop : Smartphone} size={22} />
              </span>
              <div className="flex flex-col gap-1">
                <Heading as="h2" size="section" align="start">Switch device</Heading>
                <Text size="md">
                  {onPhone ? 'Continue on your computer.' : 'Scan a code to continue on your phone.'} You’ll pick up where you left off.
                </Text>
              </div>
            </div>
            <Button onClick={() => send({ type: onPhone ? 'SWITCH_TO_COMPUTER' : 'SWITCH_TO_PHONE' })}>
              {onPhone ? 'Continue on a computer' : 'Continue on my phone'}
            </Button>
            <Button variant="secondary" onClick={close}>{onPhone ? 'Cancel' : 'Not now'}</Button>
          </>
        )}

        {(phase === 'qrPreparing' || phase === 'qrReady' || phase === 'qrFailed') && (
          <>
            <Heading as="h2" size="section">Scan with your phone</Heading>
            <div className="flex justify-center">
              <QrCode value={context.handoffLink} size={200} />
            </div>
            {phase === 'qrFailed' ? (
              <Text role="alert" tone="danger" align="center">We couldn’t create a code. Check your connection.</Text>
            ) : (
              <Text role="status" align="center">Waiting for your phone…</Text>
            )}
            {phase === 'qrFailed' && <Button onClick={() => send({ type: 'RETRY' })}>Try again</Button>}
            <Button variant="secondary" onClick={close}>Cancel</Button>
          </>
        )}

        {(phase === 'codePreparing' || phase === 'codeReady' || phase === 'codeExpired' || phase === 'codeFailed') && (
          <>
            <div className="flex flex-col gap-1.5 text-center">
              <Heading as="h2" size="section">Continue on your computer</Heading>
              <Text size="md" align="center">On your computer, open this page, choose “Continue from mobile” and type this code.</Text>
            </div>
            <div className="flex flex-col items-center gap-1.5 rounded-3xl border border-line bg-bg px-5 py-6" role="status">
              {phase === 'codeReady' || phase === 'codeExpired' ? (
                <>
                  <span aria-label={`Your code is ${context.handoffCode?.code.split('').join(' ')}`} className={`text-[44px] font-bold tabular-nums tracking-[0.12em] ${phase === 'codeExpired' ? 'text-muted line-through' : 'text-accent'}`}>
                    {context.handoffCode?.code.slice(0, 3)} {context.handoffCode?.code.slice(3)}
                  </span>
                  <Text size="sm" tone={phase === 'codeExpired' ? 'danger' : 'muted'}>
                    {phase === 'codeExpired' ? 'This code has expired' : `Expires in ${formatClock(secondsLeft)}`}
                  </Text>
                </>
              ) : phase === 'codeFailed' ? (
                <Text tone="danger">We couldn’t create a code.</Text>
              ) : (
                <Text>Creating your code…</Text>
              )}
            </div>
            <Button variant={phase === 'codeExpired' || phase === 'codeFailed' ? 'primary' : 'secondary'} onClick={() => send({ type: phase === 'codeFailed' ? 'RETRY' : 'NEW_CODE' })}>
              Get a new code
            </Button>
            <Button variant={phase === 'codeExpired' ? 'secondary' : 'primary'} onClick={close}>Stay on this device</Button>
          </>
        )}
      </div>
    </Dialog>
  );
}

/** Two minutes before everything is deleted. */
export function TimeoutDialog({ open, send, secondsLeft }: { open: boolean; send: Send; secondsLeft: number }) {
  return (
    <Dialog open={open} label="Are you still there?" dismissible={false}>
      <div className="flex flex-col gap-4 text-center">
        <Heading as="h2" size="title">Are you still there?</Heading>
        <Text size="lg" align="center">Your progress will be lost if you don’t continue</Text>
        <div role="timer" aria-live="off" className="text-[44px] font-bold tabular-nums">{formatClock(secondsLeft)}</div>
        <Text size="sm" align="center">left before your progress is lost</Text>
        <Button onClick={() => send({ type: 'CONTINUE_SESSION' })}>Continue</Button>
        <Button variant="secondary" onClick={() => send({ type: 'DELETE_AND_EXIT' })}>Delete and exit</Button>
      </div>
    </Dialog>
  );
}

export function HelpDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} label="Help">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Icon icon={LifeBuoy} size={22} className="text-accent" />
          <Heading as="h2" size="section">Help</Heading>
        </div>
        <ul className="flex list-disc flex-col gap-2 ps-5 text-[15px] text-muted">
          <li>Use a plain surface and bright, even light.</li>
          <li>Fit all four corners of your ID in the frame and avoid glare.</li>
          <li>Camera not working? You can upload a photo of your ID or switch device.</li>
          <li>Nothing is saved before you submit. If you stop, everything is deleted.</li>
        </ul>
        <Text size="md">Still stuck? Email {copy.support}</Text>
        <Button onClick={onClose}>Close</Button>
      </div>
    </Dialog>
  );
}
