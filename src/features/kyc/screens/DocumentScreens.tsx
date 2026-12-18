'use client';
import { Camera } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button, Icon, Text } from '@/components/ui';
import { FilePickerButton, SideList, TitleBlock } from '@/components/common';
import { CameraView, type CameraHandle } from '@/features/kyc/components';
import { StepScreen } from '@/components/layout';
import { sidesFor } from '@/lib/types';
import { copy } from '../copy';
import type { ScreenProps } from './types';

const titleFor = (context: ScreenProps['context']) => (context.side === 'back' ? copy.capture.docBack : copy.capture.docFront(context.docType));

function Aside({ context }: Pick<ScreenProps, 'context'>) {
  if (!context.docType || context.docType === 'passport') return null;
  return <SideList sides={sidesFor(context.docType)} current={context.side} done={Object.keys(context.docs) as ('front' | 'back')[]} />;
}

type Phase = 'live' | 'uploading' | 'checking';

/** Live camera, then "checking photo" in the same layout so nothing jumps. */
export function DocumentCaptureScreen({ context, send, chrome, phase }: ScreenProps & { phase: Phase }) {
  const camera = useRef<CameraHandle>(null);
  const [message, setMessage] = useState<string | null>(null);
  const busy = phase !== 'live';

  const take = () => {
    const image = camera.current?.capture();
    if (!image) return setMessage('The camera isn’t ready yet. Wait a moment and try again.');
    setMessage(null);
    send({ type: 'PHOTO', image });
  };

  return (
    <StepScreen
      step={0}
      onBack={() => send({ type: 'BACK' })}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title={titleFor(context)} subtitle={copy.capture.docHint} />}
      media={
        <CameraView
          ref={camera}
          kind="document"
          docType={context.docType}
          side={context.side}
          frozen={busy ? context.pending : null}
          label={busy ? 'Photo of your document being checked' : `Camera view. Fit the ${context.side} of your document inside the frame.`}
          onDenied={() => send({ type: 'CAMERA_DENIED' })}
        />
      }
      aside={<Aside context={context} />}
      actions={
        <>
          {/* Fixed-height slot so a message never pushes the buttons around. */}
          <div className="min-h-5" aria-live="polite">
            {message && <Text tone="danger" size="md" align="center">{message}</Text>}
          </div>
          {busy ? (
            <>
              <Button loading loadingLabel={phase === 'uploading' ? 'Uploading photo' : 'Checking photo'} />
              <Button variant="secondary" onClick={() => send({ type: 'CANCEL' })}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button onClick={take} icon={<Icon icon={Camera} />}>
                Take photo
              </Button>
              <FilePickerButton label="Upload photo" onImage={(image) => send({ type: 'PHOTO', image })} />
            </>
          )}
        </>
      }
    />
  );
}

/** A photo failed its check. The heading itself turns red and says why. */
export function ValidationFailedScreen({ context, send, chrome }: ScreenProps) {
  const failure = copy.failures[context.failure ?? 'unreadable'];
  const expired = context.failure === 'expired';
  return (
    <StepScreen
      step={0}
      onBack={() => send({ type: 'BACK' })}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title={failure.title} tone="danger" subtitle={failure.hint} />}
      media={<CameraView kind="document" docType={context.docType} side={context.side} frozen={context.pending} blurredPreview={context.failure === 'blurry'} tone="danger" label="The photo that did not pass" onDenied={() => undefined} />}
      aside={<Aside context={context} />}
      actions={
        expired ? (
          <>
            <Button onClick={() => send({ type: 'BACK' })}>Use a different ID</Button>
            <Button variant="secondary" onClick={chrome.onHelp}>Contact support</Button>
          </>
        ) : (
          <>
            <Button onClick={() => send({ type: 'RETAKE' })} icon={<Icon icon={Camera} />}>Retake photo</Button>
            <FilePickerButton label="Upload photo" onImage={(image) => send({ type: 'PHOTO', image })} />
          </>
        )
      }
    />
  );
}

/** Shared by documents and the selfie. */
export function UploadFailedScreen({ context, send, chrome, kind }: ScreenProps & { kind: 'document' | 'selfie' }) {
  return (
    <StepScreen
      step={kind === 'document' ? 0 : 1}
      onBack={() => send({ type: 'BACK' })}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title="Upload failed" tone="danger" subtitle="Check your connection and try again" />}
      media={<CameraView kind={kind} docType={context.docType} side={context.side} frozen={kind === 'document' ? context.pending : context.selfie} tone="danger" label="The photo that did not upload" onDenied={() => undefined} />}
      actions={
        <>
          <Button onClick={() => send({ type: 'RETRY' })}>Try again</Button>
          <Button variant="secondary" onClick={() => send({ type: 'RETAKE' })}>Retake photo</Button>
        </>
      }
    />
  );
}

/** After three bad photos: stop nagging, offer ways out. Never a dead end. */
export function HelpScreen({ send, chrome }: ScreenProps) {
  return (
    <StepScreen
      step={0}
      onBack={() => send({ type: 'BACK' })}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title="Let’s try another way" subtitle="A few photos haven’t worked. These usually help." desktopAlign="center" />}
      actions={
        <>
          <Button onClick={() => send({ type: 'TRY_AGAIN' })}>Try the camera again</Button>
          <FilePickerButton label="Upload a photo" onImage={(image) => send({ type: 'PHOTO', image })} />
          {chrome.onSwitch && (
            <Button variant="ghost" onClick={chrome.onSwitch}>
              Switch device
            </Button>
          )}
        </>
      }
    >
      <ul className="flex w-full max-w-105 list-disc flex-col gap-2 ps-6 text-[17px] text-muted">
        <li>Use a plain, dark surface</li>
        <li>Move to bright, even light</li>
        <li>Hold still and let the camera focus</li>
      </ul>
    </StepScreen>
  );
}
