'use client';
import { Camera } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button, Icon, Text } from '@/components/ui';
import { FaceMatchGraphic, LivenessRing, CameraView, type CameraHandle } from '@/features/kyc/components';
import { TitleBlock } from '@/components/common';
import { StepScreen } from '@/components/layout';
import { copy } from '../copy';
import type { ScreenProps } from './types';

export function SelfieScreen({ context, send, chrome, busy }: ScreenProps & { busy: boolean }) {
  const camera = useRef<CameraHandle>(null);
  const [message, setMessage] = useState<string | null>(null);
  return (
    <StepScreen
      step={1}
      onBack={() => send({ type: 'BACK' })}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title={copy.capture.selfie} subtitle={copy.capture.selfieHint} />}
      media={
        <CameraView
          ref={camera}
          kind="selfie"
          frozen={busy ? context.selfie : null}
          label="Camera view. Keep your face inside the oval."
          onDenied={() => send({ type: 'CAMERA_DENIED' })}
        />
      }
      actions={
        <>
          <div className="min-h-5" aria-live="polite">
            {message && <Text tone="danger" align="center">{message}</Text>}
          </div>
          {busy ? (
            <>
              <Button loading loadingLabel="Uploading selfie" />
              <Button variant="secondary" onClick={() => send({ type: 'CANCEL' })}>Cancel</Button>
            </>
          ) : (
            <>
              <Button
                icon={<Icon icon={Camera} />}
                onClick={() => {
                  const image = camera.current?.capture();
                  if (!image) return setMessage('The camera isn’t ready yet. Wait a moment and try again.');
                  setMessage(null);
                  send({ type: 'PHOTO', image });
                }}
              >
                Take photo
              </Button>
              {chrome.onSwitch && (
                <Button variant="ghost" onClick={chrome.onSwitch}>
                  Camera not working? Switch device
                </Button>
              )}
            </>
          )}
        </>
      }
    />
  );
}

type Liveness = 'left' | 'leftDone' | 'right' | 'rightDone';

export function LivenessScreen({ send, chrome, phase }: Pick<ScreenProps, 'send' | 'chrome'> & { phase: Liveness }) {
  const dir = phase === 'left' || phase === 'leftDone' ? 'left' : 'right';
  const done = phase === 'leftDone' || phase === 'rightDone';
  return (
    <StepScreen
      step={1}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={
        <TitleBlock
          title={dir === 'left' ? 'Look left' : 'Look right'}
          subtitle={dir === 'left' ? 'Slowly turn your head to the left' : 'Now slowly turn to the right'}
        />
      }
      media={
        <div className="relative">
          <CameraView kind="selfie" label="Camera view" frozen={null} showOutline={false} onDenied={() => undefined} />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <LivenessRing key={dir} dir={dir} phase={done ? 'done' : 'turning'} />
          </div>
        </div>
      }
      actions={
        <>
          <div className="min-h-5" role="status" aria-live="polite">
            <span className="sr-only">{done ? (dir === 'left' ? 'Left turn complete' : 'Right turn complete') : ''}</span>
          </div>
          <Button variant="secondary" onClick={() => send({ type: 'CANCEL' })}>Cancel</Button>
        </>
      }
    />
  );
}

type Match = 'comparing' | 'matched' | 'noMatch' | 'failed';

export function FaceMatchScreen({ context, send, chrome, phase }: ScreenProps & { phase: Match }) {
  const graphic = (state: 'comparing' | 'matched' | 'nomatch') => (
    <div className="mx-auto flex h-95 w-full justify-center lg:h-110">
      <FaceMatchGraphic state={state} docType={context.docType} idImage={context.docs.front} selfie={context.selfie} />
    </div>
  );
  if (phase === 'failed') {
    return (
      <StepScreen
        step={1}
        onSwitch={chrome.onSwitch}
        onHelp={chrome.onHelp}
        title={<TitleBlock title="Matching failed" tone="danger" subtitle="Check your connection and try again" />}
        media={graphic('comparing')}
        actions={<Button onClick={() => send({ type: 'RETRY' })}>Try again</Button>}
      />
    );
  }
  const config = {
    comparing: { title: 'Comparing face and ID', subtitle: 'This only takes a few seconds', tone: 'default' as const, state: 'comparing' as const },
    matched: { title: 'Faces match', subtitle: 'Your selfie matches your ID photo', tone: 'success' as const, state: 'matched' as const },
    noMatch: { title: 'Faces don’t match', subtitle: 'Retake your selfie in good light', tone: 'danger' as const, state: 'nomatch' as const },
  }[phase];
  return (
    <StepScreen
      step={1}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title={config.title} subtitle={config.subtitle} tone={config.tone} />}
      media={graphic(config.state)}
      actions={
        phase === 'comparing' ? (
          <>
            <Button loading loadingLabel="Matching…" />
            <Button variant="secondary" onClick={() => send({ type: 'CANCEL' })}>Cancel</Button>
          </>
        ) : phase === 'matched' ? (
          <Button onClick={() => send({ type: 'NEXT' })}>Next</Button>
        ) : (
          <>
            <Button onClick={() => send({ type: 'RETAKE_SELFIE' })}>Retake selfie</Button>
            <Button variant="secondary" onClick={() => send({ type: 'RETAKE_ID' })}>Retake ID photo</Button>
          </>
        )
      }
    />
  );
}
