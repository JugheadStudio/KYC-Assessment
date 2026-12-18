'use client';
import { Camera, CameraOff } from 'lucide-react';
import { useState } from 'react';
import { Button, Icon, Text } from '@/components/ui';
import { FilePickerButton, HeroIcon, Note, TitleBlock } from '@/components/common';
import { StepScreen } from '@/components/layout';
import { requestCameraAccess } from '@/lib/useCamera';
import type { ScreenProps } from './types';

interface PermissionProps extends ScreenProps {
  kind: 'document' | 'selfie';
}

/** Explains why we want the camera before the browser prompt appears. */
export function AllowCameraScreen({ send, chrome, kind, context }: PermissionProps) {
  const [busy, setBusy] = useState(false);
  return (
    <StepScreen
      step={kind === 'document' ? 0 : 1}
      onBack={() => send({ type: 'BACK' })}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title="Allow camera access" subtitle="We use your camera to take a photo of your ID and a selfie." desktopAlign="center" />}
      actions={
        <>
          <Button
            loading={busy}
            loadingLabel="Waiting for permission…"
            icon={<Icon icon={Camera} />}
            onClick={async () => {
              setBusy(true);
              const result = await requestCameraAccess(kind === 'selfie' ? 'user' : 'environment');
              setBusy(false);
              send({ type: result === 'granted' ? 'CAMERA_GRANTED' : 'CAMERA_DENIED' });
            }}
          >
            Allow camera
          </Button>
          {kind === 'document' && <FilePickerButton label="Upload a photo instead" onImage={(image) => send({ type: 'PHOTO', image })} />}
        </>
      }
    >
      <HeroIcon icon={Camera} />
      <Text size="md" align="center" className="max-w-85">
        Photos are only used to verify who you are. {context.device === 'phone' ? 'Your phone will ask you to confirm.' : 'Your browser will ask you to confirm.'}
      </Text>
    </StepScreen>
  );
}

/** The browser (or the user) blocked the camera. The way back is a settings change we cannot make for them. */
export function CameraDeniedScreen({ context, send, chrome, kind }: PermissionProps) {
  const [busy, setBusy] = useState(false);
  const [stillBlocked, setStillBlocked] = useState(false);
  return (
    <StepScreen
      step={kind === 'document' ? 0 : 1}
      onBack={() => send({ type: 'BACK' })}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title="Camera is blocked" tone="danger" subtitle={kind === 'selfie' ? 'Allow camera access to take your selfie, or continue on another device.' : 'Allow camera access to take your photo, or upload one instead.'} desktopAlign="center" />}
      actions={
        <>
          <Button
            loading={busy}
            loadingLabel="Checking…"
            onClick={async () => {
              setBusy(true);
              const result = await requestCameraAccess(kind === 'selfie' ? 'user' : 'environment');
              setBusy(false);
              if (result === 'granted') send({ type: 'CAMERA_GRANTED' });
              else setStillBlocked(true);
            }}
          >
            Try again
          </Button>
          {kind === 'document' ? (
            <FilePickerButton label="Upload a photo instead" onImage={(image) => send({ type: 'PHOTO', image })} />
          ) : (
            chrome.onSwitch && (
              <Button variant="secondary" onClick={chrome.onSwitch}>
                {context.device === 'phone' ? 'Continue on a computer' : 'Continue on my phone'}
              </Button>
            )
          )}
        </>
      }
    >
      <HeroIcon icon={CameraOff} tone="danger" />
      <Note icon={CameraOff} role={stillBlocked ? 'alert' : undefined}>
        {stillBlocked ? 'The camera is still blocked. ' : ''}Open this site’s settings in your browser, allow the camera, then tap Try again.
      </Note>
    </StepScreen>
  );
}
