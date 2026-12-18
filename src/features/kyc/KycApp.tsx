'use client';
import { useMachine } from '@xstate/react';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useSyncExternalStore } from 'react';
import type { Credentials } from '@/lib/api';
import { demoFlagsFromUrl, detectDevice } from '@/lib/device';
import type { Device } from '@/lib/types';
import { useCountdown } from '@/lib/useCountdown';
import { WARNING_GRACE_MS } from './machine/constants';
import { useSessionSync, useWindowSignals, useWarningCountdown } from './hooks';
import { createKycMachine } from './machine/kycMachine';
import type { KycInput } from './machine/types';
import { Spinner } from '@/components/ui';
import { CameraDeniedScreen, AllowCameraScreen } from './screens/CameraPermissionScreens';
import { DeviceChoiceScreen } from './screens/DeviceChoiceScreen';
import { DocTypeScreen } from './screens/DocTypeScreen';
import { DocumentCaptureScreen, HelpScreen, UploadFailedScreen, ValidationFailedScreen } from './screens/DocumentScreens';
import { HelpDialog, SwitchDevicePanel, TimeoutDialog, type SwitchPhase } from './screens/Overlays';
import { QrScreen } from './screens/QrScreen';
import { RemoteScreen } from './screens/RemoteScreen';
import { ErrorScreen, OfflineScreen, ProcessingScreen, ResultScreen, SessionExpiredScreen } from './screens/ResultScreens';
import { ReviewScreen } from './screens/ReviewScreen';
import { FaceMatchScreen, LivenessScreen, SelfieScreen } from './screens/SelfieScreens';
import { StartScreen } from './screens/StartScreen';

interface Props {
  /** Phone arriving from a QR code: already has credentials and resumes the session. */
  resume?: Credentials;
}

/** Waits for the browser (device type, URL flags), then starts the machine. */
export function KycApp({ resume }: Props) {
  // false while server-rendering, true once hydrated: device type and URL flags are browser-only.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const input = useMemo<KycInput | null>(() => {
    if (!hydrated) return null;
    const device: Device = resume ? 'phone' : detectDevice();
    return { device, demo: demoFlagsFromUrl(), credentials: resume };
  }, [hydrated, resume]);
  if (!input) return <Splash />;
  return <Journey input={input} />;
}

const Splash = () => (
  <div className="flex min-h-dvh items-center justify-center text-muted" role="status">
    <Spinner className="size-7" />
    <span className="sr-only">Loading</span>
  </div>
);

function Journey({ input }: { input: KycInput }) {
  const machine = useMemo(() => createKycMachine(), []);
  const [machineState, send] = useMachine(machine, { input });
  const router = useRouter();
  const [helpOpen, setHelpOpen] = useState(false);

  useSessionSync(machineState, send);
  useWindowSignals(send);

  const context = machineState.context;
  const isIn = machineState.matches.bind(machineState);

  // ---- overlays -----------------------------------------------------------
  const warning = isIn({ session: 'warning' });
  const warningDeadline = useWarningCountdown(warning, WARNING_GRACE_MS);
  const warningLeft = useCountdown(warningDeadline);

  const switchPhase: SwitchPhase = isIn({ device: 'menu' })
    ? 'menu'
    : isIn({ device: { qr: 'preparing' } })
      ? 'qrPreparing'
      : isIn({ device: { qr: 'ready' } })
        ? 'qrReady'
        : isIn({ device: { qr: 'failed' } })
          ? 'qrFailed'
          : isIn({ device: { code: 'preparing' } })
            ? 'codePreparing'
            : isIn({ device: { code: 'ready' } })
              ? 'codeReady'
              : isIn({ device: { code: 'expired' } })
                ? 'codeExpired'
                : isIn({ device: { code: 'failed' } })
                  ? 'codeFailed'
                  : 'closed';

  const canSwitch =
    !!context.credentials &&
    (isIn({ journey: 'documentUpload' }) || isIn({ journey: 'documentValidation' }) || isIn({ journey: 'selfieCapture' }) || isIn({ journey: 'livenessCheck' }) || isIn({ journey: 'faceMatch' }) || isIn({ journey: 'review' }));
  const chrome = { onHelp: () => setHelpOpen(true), onSwitch: canSwitch ? () => send({ type: 'OPEN_SWITCH' }) : undefined };
  const props = { context, send, chrome };

  const overlays = (
    <>
      <SwitchDevicePanel phase={switchPhase} context={context} send={send} />
      <TimeoutDialog open={warning} send={send} secondsLeft={warningLeft} />
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );

  // ---- whole-page states take priority -----------------------------------
  let screen: React.ReactNode = null;
  if (isIn({ session: 'expired' })) {
    screen = <SessionExpiredScreen onAgain={() => send({ type: 'START_AGAIN' })} />;
  } else if (isIn({ network: 'offline' }) || isIn({ network: 'reconnecting' })) {
    screen = <OfflineScreen reconnecting={isIn({ network: 'reconnecting' })} onReconnect={() => send({ type: 'RECONNECT' })} />;
  } else {
    screen = renderJourney();
  }

  function renderJourney(): React.ReactNode {
    if (isIn({ journey: 'idle' })) return <StartScreen send={send} loading={isIn({ journey: { idle: 'starting' } })} failed={isIn({ journey: { idle: 'failed' } })} />;
    if (isIn({ journey: 'deviceSelection' }))
      return <DeviceChoiceScreen {...props} codeOpen={isIn({ journey: { deviceSelection: 'enteringCode' } })} codeBusy={isIn({ journey: { deviceSelection: 'redeeming' } })} />;
    if (isIn({ journey: 'mobileHandoff' })) return <QrScreen {...props} failed={isIn({ journey: { mobileHandoff: 'failed' } })} />;
    if (isIn({ journey: 'remote' })) return <RemoteScreen {...props} takingBack={isIn({ journey: { remote: 'takingBack' } })} />;
    if (isIn({ journey: 'resuming' })) return <Splash />;

    if (isIn({ journey: { documentUpload: 'docType' } })) return <DocTypeScreen {...props} />;
    if (isIn({ journey: { documentUpload: 'permission' } })) return <AllowCameraScreen {...props} kind="document" />;
    if (isIn({ journey: { documentUpload: 'denied' } })) return <CameraDeniedScreen {...props} kind="document" />;
    if (isIn({ journey: { documentUpload: 'live' } })) return <DocumentCaptureScreen {...props} phase="live" />;
    if (isIn({ journey: { documentUpload: 'uploading' } })) return <DocumentCaptureScreen {...props} phase="uploading" />;
    if (isIn({ journey: { documentUpload: 'uploadFailed' } })) return <UploadFailedScreen {...props} kind="document" />;
    if (isIn({ journey: { documentUpload: 'help' } })) return <HelpScreen {...props} />;
    if (isIn({ journey: { documentValidation: 'checking' } })) return <DocumentCaptureScreen {...props} phase="checking" />;
    if (isIn({ journey: { documentValidation: 'rejected' } })) return <ValidationFailedScreen {...props} />;

    if (isIn({ journey: { selfieCapture: 'permission' } })) return <AllowCameraScreen {...props} kind="selfie" />;
    if (isIn({ journey: { selfieCapture: 'denied' } })) return <CameraDeniedScreen {...props} kind="selfie" />;
    if (isIn({ journey: { selfieCapture: 'live' } })) return <SelfieScreen {...props} busy={false} />;
    if (isIn({ journey: { selfieCapture: 'uploading' } })) return <SelfieScreen {...props} busy />;
    if (isIn({ journey: { selfieCapture: 'uploadFailed' } })) return <UploadFailedScreen {...props} kind="selfie" />;

    if (isIn({ journey: 'livenessCheck' })) {
      const phase = (['left', 'leftDone', 'right', 'rightDone'] as const).find((candidate) => isIn({ journey: { livenessCheck: candidate } })) ?? 'left';
      return <LivenessScreen send={send} chrome={chrome} phase={phase} />;
    }
    if (isIn({ journey: 'faceMatch' })) {
      const phase = (['comparing', 'matched', 'noMatch', 'failed'] as const).find((candidate) => isIn({ journey: { faceMatch: candidate } })) ?? 'comparing';
      return <FaceMatchScreen {...props} phase={phase} />;
    }
    if (isIn({ journey: 'review' })) return <ReviewScreen {...props} />;
    if (isIn({ journey: 'processing' })) {
      const link = context.credentials ? `/status/${context.credentials.sessionId}#${context.credentials.token}` : '/';
      return (
        <ProcessingScreen
          summary={context.summary}
          submitFailed={isIn({ journey: { processing: 'submitFailed' } })}
          onRetry={() => send({ type: 'RETRY' })}
          onCheckLater={() => router.push(link)}
        />
      );
    }
    if (isIn({ journey: 'complete' })) return <ResultScreen summary={context.summary} onAgain={() => send({ type: 'START_AGAIN' })} />;
    if (isIn({ journey: 'error' })) return <ErrorScreen message={context.errorMessage} onAgain={() => send({ type: 'START_AGAIN' })} />;
    return <Splash />;
  }

  return (
    <>
      <main id="main">{screen}</main>
      {overlays}
    </>
  );
}
