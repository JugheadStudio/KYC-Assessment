import { assign, enqueueActions, fromPromise, raise, setup } from 'xstate';
import { api as defaultApi, NetworkError, type Api, type Credentials } from '@/lib/api';
import { demoFlagsFromUrl } from '@/lib/device';
import { getPickedDemoFlags } from '@/lib/demoFlags';
import { sidesFor, type Device, type DocType, type Side, type Snapshot } from '@/lib/types';
import {
  INACTIVITY_WARNING_MS,
  LIVENESS_PAUSE_MS,
  LIVENESS_TURN_MS,
  MAX_FAILED_PHOTOS,
  MAX_RETRIES,
  CODE_TTL_MS,
  WARNING_GRACE_MS,
} from './constants';
import type { KycContext, KycEvent, KycInput } from './types';

const nextSide = (docType: DocType | null, docs: KycContext['docs']): Side | null =>
  docType ? (sidesFor(docType).find((s) => !docs[s]) ?? null) : null;

const initialContext = ({ input }: { input: KycInput }): KycContext => ({
  credentials: input.credentials ?? null,
  device: input.device,
  demo: input.demo ?? [],
  docType: null,
  side: 'front',
  docs: {},
  pending: null,
  selfie: null,
  faceMatch: null,
  failure: null,
  failedPhotos: 0,
  retries: 0,
  camera: 'unknown',
  handoffCode: null,
  handoffLink: null,
  codeError: null,
  summary: null,
  errorMessage: null,
});

/**
 * The whole KYC journey as one machine. Four regions run in parallel:
 *  - journey: the steps the user walks through
 *  - session: inactivity timeout (warn, then delete everything)
 *  - network: online / offline
 *  - device: the "switch device" panel
 * The API is injected so tests can run the machine without a server.
 */
/** Flags are re-read from the URL or demo picker when a session is created, so the demo picker takes effect without a reload. */
const liveDemoFlags = (fallback: string[]) => {
  const fromUrl = demoFlagsFromUrl();
  if (fromUrl.length) return fromUrl;
  const picked = getPickedDemoFlags();
  return picked.length ? picked : fallback;
};

export function createKycMachine(api: Api = defaultApi) {
  const requireCredentials = (credentials: Credentials | null): Credentials => {
    if (!credentials) throw new Error('No session');
    return credentials;
  };

  return setup({
    types: {
      context: {} as KycContext,
      events: {} as KycEvent,
      input: {} as KycInput,
    },
    actors: {
      createSession: fromPromise(({ input }: { input: { demo: string[]; device: Device } }) => api.createSession(input.demo, input.device)),
      uploadDocument: fromPromise(
        ({ input }: { input: { credentials: Credentials | null; docType: DocType | null; side: Side; image: string | null } }) => {
          if (!input.docType || !input.image) throw new Error('Nothing to upload');
          return api.uploadDocument(requireCredentials(input.credentials), { docType: input.docType, side: input.side, image: input.image });
        },
      ),
      validateDocument: fromPromise(({ input }: { input: { credentials: Credentials | null; side: Side } }) =>
        api.validateDocument(requireCredentials(input.credentials), input.side),
      ),
      uploadSelfie: fromPromise(({ input }: { input: { credentials: Credentials | null; image: string | null } }) => {
        if (!input.image) throw new Error('No selfie');
        return api.uploadSelfie(requireCredentials(input.credentials), input.image);
      }),
      matchFace: fromPromise(({ input }: { input: { credentials: Credentials | null } }) => api.matchFace(requireCredentials(input.credentials))),
      submit: fromPromise(({ input }: { input: { credentials: Credentials | null } }) => api.submit(requireCredentials(input.credentials))),
      loadSnapshot: fromPromise(({ input }: { input: { credentials: Credentials | null } }) => api.getSnapshot(requireCredentials(input.credentials))),
      redeemCode: fromPromise(({ input }: { input: { code: string } }) => api.redeemCode(input.code)),
      takeControl: fromPromise(({ input }: { input: { credentials: Credentials | null; device: 'desktop' | 'phone' } }) =>
        api.takeControl(requireCredentials(input.credentials), input.device),
      ),
      handoffCode: fromPromise(({ input }: { input: { credentials: Credentials | null } }) => api.createHandoffCode(requireCredentials(input.credentials))),
      handoffLink: fromPromise(async ({ input }: { input: { credentials: Credentials | null } }) => {
        const credentials = requireCredentials(input.credentials);
        const { secret } = await api.createHandoffLink(credentials);
        return `${globalThis.location?.origin ?? ""}/mobile/${credentials.sessionId}#${secret}`;
      }),
      ping: fromPromise(() => api.ping()),
      deleteSession: fromPromise(({ input }: { input: { credentials: Credentials | null } }) =>
        input.credentials ? api.deleteSession(input.credentials).catch(() => undefined) : Promise.resolve(undefined),
      ),
    },
    guards: {
      hasCreds: ({ context }) => !!context.credentials,
      isDesktop: ({ context }) => context.device === 'desktop',
      cameraDenied: ({ context }) => context.camera === 'denied',
      cameraGranted: ({ context }) => context.camera === 'granted',
      canRetry: ({ context }) => context.retries < MAX_RETRIES,
      tooManyFailures: ({ context }) => context.failedPhotos + 1 >= MAX_FAILED_PHOTOS,
      checkPassed: (_, params: { ok: boolean }) => params.ok,
      moreSides: ({ context }) => nextSide(context.docType, context.docs) !== null,
      controlLost: ({ context, event }) =>
        event.type === 'SESSION_UPDATE' && !!event.summary.controller && event.summary.controller !== context.device,
      controlBack: ({ context, event }) =>
        event.type === 'SESSION_UPDATE' && event.summary.controller === context.device,
      phoneConnected: ({ event }) => event.type === 'SESSION_UPDATE' && event.summary.phoneConnected && event.summary.controller === 'phone',
      isProcessing: ({ event }) => event.type === 'SESSION_UPDATE' && event.summary.status === 'processing',
      isFinished: ({ event }) =>
        event.type === 'SESSION_UPDATE' && (event.summary.status === 'verified' || event.summary.status === 'rejected'),
      matched: (_, params: { matched: boolean }) => params.matched,
      snapshotProcessing: ({ context }) => context.summary?.status === 'processing',
      snapshotFinished: ({ context }) => context.summary?.status === 'verified' || context.summary?.status === 'rejected',
      snapshotNoDoc: ({ context }) => !context.docType,
      snapshotNeedsSide: ({ context }) => nextSide(context.docType, context.docs) !== null,
      snapshotNoSelfie: ({ context }) => !context.selfie,
      snapshotNotMatched: ({ context }) => !context.summary?.faceMatched,
    },
    actions: {
      assignSnapshot: assign(({ context, event }) => {
        const machineState = (event as unknown as { output: Snapshot }).output;
        const docs = machineState.docs;
        return {
          docType: machineState.docType,
          docs,
          selfie: machineState.selfie,
          summary: machineState,
          side: nextSide(machineState.docType, docs) ?? context.side,
          faceMatch: machineState.faceMatched ? { matched: true, score: 1 } : null,
        };
      }),
      noteRetry: assign({ retries: ({ context }) => context.retries + 1 }),
      // A dropped connection also flips the network region, which shows the offline screen.
      offlineIfNetwork: enqueueActions(({ event, enqueue }) => {
        if ((event as { error?: unknown }).error instanceof NetworkError) enqueue.raise({ type: 'OFFLINE' });
      }),
      clearAfterId: assign({ selfie: null, faceMatch: null }),
      resetAll: assign(({ context }) => ({ ...initialContext({ input: { device: context.device, demo: context.demo } }) })),
    },
    delays: {
      inactivityWarning: INACTIVITY_WARNING_MS,
      warningGrace: WARNING_GRACE_MS,
      livenessTurn: LIVENESS_TURN_MS,
      livenessPause: LIVENESS_PAUSE_MS,
      codeTtl: CODE_TTL_MS,
    },
  }).createMachine({
    id: 'kyc',
    type: 'parallel',
    context: initialContext,
    states: {
      // -------------------- journey ----------------------------------------
      journey: {
        initial: 'boot',
        states: {
          boot: {
            always: [{ guard: 'hasCreds', target: 'resuming' }, { target: 'idle' }],
          },

          idle: {
            initial: 'ready',
            states: {
              ready: {
                on: {
                  START: [{ guard: 'hasCreds', target: '#kyc.journey.routeAfterStart' }, { target: 'starting' }],
                },
              },
              starting: {
                invoke: {
                  src: 'createSession',
                  input: ({ context }) => ({ demo: liveDemoFlags(context.demo), device: context.device }),
                  onDone: {
                    target: '#kyc.journey.routeAfterStart',
                    actions: assign({ credentials: ({ event }) => ({ sessionId: event.output.sessionId, token: event.output.token }) }),
                  },
                  onError: { target: 'failed', actions: assign({ errorMessage: 'We couldn’t start your check.' }) },
                },
              },
              failed: { on: { RETRY: 'starting' } },
            },
          },

          routeAfterStart: {
            always: [{ guard: 'isDesktop', target: 'deviceSelection' }, { target: 'documentUpload' }],
          },

          deviceSelection: {
            initial: 'choosing',
            on: { BACK: 'idle.ready' },
            states: {
              choosing: {
                on: {
                  USE_THIS_DEVICE: '#kyc.journey.documentUpload',
                  USE_PHONE: '#kyc.journey.mobileHandoff',
                  OPEN_CODE_ENTRY: { target: 'enteringCode', actions: assign({ codeError: null }) },
                },
              },
              enteringCode: {
                on: {
                  CLOSE_CODE_ENTRY: 'choosing',
                  SUBMIT_CODE: 'redeeming',
                },
              },
              redeeming: {
                invoke: {
                  src: 'redeemCode',
                  input: ({ event }) => ({ code: event.type === 'SUBMIT_CODE' ? event.code : '' }),
                  onDone: {
                    target: '#kyc.journey.resuming',
                    actions: assign({ credentials: ({ event }) => ({ sessionId: event.output.sessionId, token: event.output.token }) }),
                  },
                  onError: {
                    target: 'enteringCode',
                    actions: assign({ codeError: ({ event }) => ((event.error as { code?: never }).code ?? 'server_error') }),
                  },
                },
              },
            },
          },

          // Desktop shows a QR code and waits for the phone to open it.
          mobileHandoff: {
            initial: 'preparing',
            on: { CANCEL: 'deviceSelection', BACK: 'deviceSelection', USE_THIS_DEVICE: 'documentUpload' },
            states: {
              preparing: {
                invoke: {
                  src: 'handoffLink',
                  input: ({ context }) => ({ credentials: context.credentials }),
                  onDone: { target: 'waiting', actions: assign({ handoffLink: ({ event }) => event.output }) },
                  onError: 'failed',
                },
              },
              waiting: {
                on: { SESSION_UPDATE: { guard: 'phoneConnected', target: '#kyc.journey.remote' } },
              },
              failed: { on: { RETRY: 'preparing' } },
            },
          },

          // Another device is driving. This one shows "continue on your other device".
          remote: {
            initial: 'waiting',
            states: {
              waiting: {
                on: {
                  SESSION_UPDATE: [
                    { guard: 'isFinished', target: '#kyc.journey.complete', actions: assign({ summary: ({ event }) => event.summary }) },
                    { guard: 'isProcessing', target: '#kyc.journey.processing.waiting', actions: assign({ summary: ({ event }) => event.summary }) },
                    { guard: 'controlBack', target: '#kyc.journey.resuming' },
                    { actions: assign({ summary: ({ event }) => event.summary }) },
                  ],
                  TAKE_BACK: 'takingBack',
                },
              },
              takingBack: {
                invoke: {
                  src: 'takeControl',
                  input: ({ context }) => ({ credentials: context.credentials, device: context.device }),
                  onDone: '#kyc.journey.resuming',
                  onError: 'waiting',
                },
              },
            },
          },

          // Load whatever the other device captured, then continue from the right step.
          resuming: {
            initial: 'loading',
            states: {
              loading: {
                invoke: {
                  src: 'loadSnapshot',
                  input: ({ context }) => ({ credentials: context.credentials }),
                  onDone: { target: 'routing', actions: 'assignSnapshot' },
                  onError: { target: '#kyc.journey.error', actions: assign({ errorMessage: 'We couldn’t load your session.' }) },
                },
              },
              routing: {
                always: [
                  { guard: 'snapshotFinished', target: '#kyc.journey.complete' },
                  { guard: 'snapshotProcessing', target: '#kyc.journey.processing.waiting' },
                  { guard: 'snapshotNoDoc', target: '#kyc.journey.documentUpload.docType' },
                  { guard: 'snapshotNeedsSide', target: '#kyc.journey.documentUpload.routing' },
                  { guard: 'snapshotNoSelfie', target: '#kyc.journey.selfieCapture.routing' },
                  { guard: 'snapshotNotMatched', target: '#kyc.journey.livenessCheck' },
                  { target: '#kyc.journey.review' },
                ],
              },
            },
          },

          // -------------------- document capture ---------------------------
          documentUpload: {
            initial: 'docType',
            on: { SESSION_UPDATE: { guard: 'controlLost', target: 'remote' } },
            states: {
              docType: {
                on: {
                  SELECT_DOC_TYPE: {
                    actions: assign(({ event, context }) => ({
                      docType: event.docType,
                      // Switching type starts the documents over.
                      docs: event.docType === context.docType ? context.docs : {},
                      side: 'front' as Side,
                    })),
                  },
                  CONTINUE: { guard: ({ context }) => !!context.docType, target: 'routing' },
                  BACK: [{ guard: 'isDesktop', target: '#kyc.journey.deviceSelection' }, { target: '#kyc.journey.idle.ready' }],
                },
              },
              routing: {
                always: [
                  { guard: 'cameraDenied', target: 'denied' },
                  { guard: 'cameraGranted', target: 'live' },
                  { target: 'permission' },
                ],
              },
              permission: {
                on: {
                  CAMERA_GRANTED: { target: 'live', actions: assign({ camera: 'granted' }) },
                  CAMERA_DENIED: { target: 'denied', actions: assign({ camera: 'denied' }) },
                  PHOTO: { target: 'uploading', actions: assign({ pending: ({ event }) => event.image, retries: 0 }) },
                  BACK: 'docType',
                },
              },
              live: {
                on: {
                  PHOTO: { target: 'uploading', actions: assign({ pending: ({ event }) => event.image, retries: 0 }) },
                  CAMERA_DENIED: { target: 'denied', actions: assign({ camera: 'denied' }) },
                  BACK: [
                    { guard: ({ context }) => context.side === 'back', actions: assign({ side: 'front' as Side }), target: 'routing', reenter: true },
                    { target: 'docType' },
                  ],
                },
              },
              denied: {
                on: {
                  CAMERA_GRANTED: { target: 'live', actions: assign({ camera: 'granted' }) },
                  PHOTO: { target: 'uploading', actions: assign({ pending: ({ event }) => event.image, retries: 0 }) },
                  BACK: 'docType',
                },
              },
              uploading: {
                on: { CANCEL: 'routing' },
                invoke: {
                  src: 'uploadDocument',
                  input: ({ context }) => ({ credentials: context.credentials, docType: context.docType, side: context.side, image: context.pending }),
                  onDone: '#kyc.journey.documentValidation',
                  onError: { target: 'uploadFailed', actions: ['noteRetry', 'offlineIfNetwork'] },
                },
              },
              uploadFailed: {
                on: {
                  RETRY: [{ guard: 'canRetry', target: 'uploading' }, { target: 'help' }],
                  RETAKE: 'routing',
                },
              },
              // After several bad photos we stop nagging and offer ways out.
              help: {
                on: {
                  TRY_AGAIN: { target: 'routing', actions: assign({ failedPhotos: 0, retries: 0 }) },
                  PHOTO: { target: 'uploading', actions: assign({ pending: ({ event }) => event.image, retries: 0 }) },
                },
              },
            },
          },

          documentValidation: {
            initial: 'checking',
            on: { SESSION_UPDATE: { guard: 'controlLost', target: 'remote' } },
            states: {
              checking: {
                on: { CANCEL: '#kyc.journey.documentUpload.routing' },
                invoke: {
                  src: 'validateDocument',
                  input: ({ context }) => ({ credentials: context.credentials, side: context.side }),
                  onDone: [
                    {
                      guard: { type: 'checkPassed', params: ({ event }) => ({ ok: event.output.ok }) },
                      target: 'passed',
                      actions: assign({
                        docs: ({ context }) => (context.pending ? { ...context.docs, [context.side]: context.pending } : context.docs),
                        failedPhotos: 0,
                        failure: null,
                      }),
                    },
                    {
                      guard: 'tooManyFailures',
                      target: '#kyc.journey.documentUpload.help',
                      actions: assign({ failure: ({ event }) => event.output.failure ?? 'unreadable', failedPhotos: ({ context }) => context.failedPhotos + 1 }),
                    },
                    {
                      target: 'rejected',
                      actions: assign({ failure: ({ event }) => event.output.failure ?? 'unreadable', failedPhotos: ({ context }) => context.failedPhotos + 1 }),
                    },
                  ],
                  onError: { target: '#kyc.journey.documentUpload.uploadFailed', actions: ['noteRetry', 'offlineIfNetwork'] },
                },
              },
              rejected: {
                on: {
                  BACK: '#kyc.journey.documentUpload.docType',
                  RETAKE: { target: '#kyc.journey.documentUpload.routing', actions: assign({ pending: null }) },
                  PHOTO: { target: '#kyc.journey.documentUpload.uploading', actions: assign({ pending: ({ event }) => event.image, retries: 0 }) },
                },
              },
              passed: {
                always: [
                  {
                    guard: 'moreSides',
                    target: '#kyc.journey.documentUpload.routing',
                    actions: assign(({ context }) => ({ side: nextSide(context.docType, context.docs) ?? context.side, pending: null })),
                  },
                  { target: '#kyc.journey.selfieCapture', actions: assign({ pending: null }) },
                ],
              },
            },
          },

          // -------------------- selfie -------------------------------------
          selfieCapture: {
            initial: 'routing',
            on: {
              SESSION_UPDATE: { guard: 'controlLost', target: 'remote' },
              // Back means "retake the last ID photo". Anything captured after it is cleared.
              BACK: {
                target: '#kyc.journey.documentUpload.routing',
                actions: assign(({ context }) => {
                  const sides = context.docType ? sidesFor(context.docType) : (['front'] as Side[]);
                  const last = sides[sides.length - 1] ?? 'front';
                  const docs = { ...context.docs };
                  delete docs[last];
                  return { docs, side: last, selfie: null, faceMatch: null };
                }),
              },
            },
            states: {
              routing: {
                always: [
                  { guard: 'cameraDenied', target: 'denied' },
                  { guard: 'cameraGranted', target: 'live' },
                  { target: 'permission' },
                ],
              },
              permission: {
                on: {
                  CAMERA_GRANTED: { target: 'live', actions: assign({ camera: 'granted' }) },
                  CAMERA_DENIED: { target: 'denied', actions: assign({ camera: 'denied' }) },
                },
              },
              live: {
                on: {
                  PHOTO: { target: 'uploading', actions: assign({ selfie: ({ event }) => event.image, retries: 0 }) },
                  CAMERA_DENIED: { target: 'denied', actions: assign({ camera: 'denied' }) },
                },
              },
              denied: {
                on: {
                  CAMERA_GRANTED: { target: 'live', actions: assign({ camera: 'granted' }) },
                  PHOTO: { target: 'uploading', actions: assign({ selfie: ({ event }) => event.image, retries: 0 }) },
                },
              },
              uploading: {
                on: { CANCEL: 'routing' },
                invoke: {
                  src: 'uploadSelfie',
                  input: ({ context }) => ({ credentials: context.credentials, image: context.selfie }),
                  onDone: '#kyc.journey.livenessCheck',
                  onError: { target: 'uploadFailed', actions: ['noteRetry', 'offlineIfNetwork'] },
                },
              },
              uploadFailed: {
                on: {
                  RETRY: [{ guard: 'canRetry', target: 'uploading' }, { target: 'routing' }],
                  RETAKE: { target: 'routing', actions: assign({ selfie: null }) },
                },
              },
            },
          },

          // -------------------- mock liveness (no real detection) ----------
          livenessCheck: {
            initial: 'left',
            on: {
              CANCEL: 'selfieCapture.routing',
              SESSION_UPDATE: { guard: 'controlLost', target: 'remote' },
            },
            states: {
              left: { after: { livenessTurn: 'leftDone' } },
              leftDone: { after: { livenessPause: 'right' } },
              right: { after: { livenessTurn: 'rightDone' } },
              rightDone: { after: { livenessPause: '#kyc.journey.faceMatch' } },
            },
          },

          faceMatch: {
            initial: 'comparing',
            on: {
              CANCEL: 'selfieCapture.routing',
              SESSION_UPDATE: { guard: 'controlLost', target: 'remote' },
            },
            states: {
              comparing: {
                invoke: {
                  src: 'matchFace',
                  input: ({ context }) => ({ credentials: context.credentials }),
                  onDone: [
                    {
                      guard: { type: 'matched', params: ({ event }) => ({ matched: event.output.matched }) },
                      target: 'matched',
                      actions: assign({ faceMatch: ({ event }) => event.output }),
                    },
                    { target: 'noMatch', actions: assign({ faceMatch: ({ event }) => event.output }) },
                  ],
                  onError: { target: 'failed', actions: 'offlineIfNetwork' },
                },
              },
              matched: { on: { NEXT: '#kyc.journey.review' } },
              noMatch: {
                on: {
                  RETAKE_SELFIE: { target: '#kyc.journey.selfieCapture.routing', actions: assign({ selfie: null, faceMatch: null }) },
                  RETAKE_ID: {
                    target: '#kyc.journey.documentUpload.routing',
                    actions: assign({ docs: {}, side: 'front' as Side, selfie: null, faceMatch: null, failedPhotos: 0 }),
                  },
                },
              },
              failed: { on: { RETRY: 'comparing' } },
            },
          },

          review: {
            on: {
              SUBMIT: 'processing',
              EDIT_ID: {
                target: 'documentUpload.routing',
                actions: assign({ docs: {}, side: 'front' as Side, selfie: null, faceMatch: null, failedPhotos: 0 }),
              },
              EDIT_SELFIE: { target: 'selfieCapture.routing', actions: 'clearAfterId' },
              SESSION_UPDATE: { guard: 'controlLost', target: 'remote' },
            },
          },

          // -------------------- after submit -------------------------------
          processing: {
            initial: 'submitting',
            entry: raise({ type: 'SUBMITTED' }),
            states: {
              submitting: {
                invoke: {
                  src: 'submit',
                  input: ({ context }) => ({ credentials: context.credentials }),
                  onDone: { target: 'waiting', actions: assign({ summary: ({ event }) => event.output }) },
                  onError: { target: 'submitFailed', actions: 'offlineIfNetwork' },
                },
              },
              submitFailed: { on: { RETRY: 'submitting' } },
              waiting: {
                on: {
                  SESSION_UPDATE: [
                    { guard: 'isFinished', target: '#kyc.journey.complete', actions: assign({ summary: ({ event }) => event.summary }) },
                    { actions: assign({ summary: ({ event }) => event.summary }) },
                  ],
                },
              },
            },
          },

          complete: {
            on: { START_AGAIN: { target: 'idle', actions: 'resetAll' } },
          },

          error: {
            on: { START_AGAIN: { target: 'idle', actions: 'resetAll' } },
          },
        },
      },

      // -------------------- session timeout --------------------------------
      session: {
        initial: 'dormant',
        states: {
          dormant: { always: { guard: 'hasCreds', target: 'active' }, on: { SESSION_UPDATE: {} } },
          active: {
            // Any user activity restarts the clock.
            after: { inactivityWarning: 'warning' },
            on: { ACTIVITY: { target: 'active', reenter: true }, SUBMITTED: 'done' },
          },
          warning: {
            after: { warningGrace: 'expired' },
            on: { CONTINUE_SESSION: 'active', DELETE_AND_EXIT: 'expired', SUBMITTED: 'done' },
          },
          expired: {
            // Delete everything. There is no resume flow by design.
            invoke: { src: 'deleteSession', input: ({ context }) => ({ credentials: context.credentials }) },
            on: { START_AGAIN: { target: 'dormant', actions: 'resetAll' } },
          },
          done: {},
        },
      },

      // -------------------- network ----------------------------------------
      network: {
        initial: 'online',
        states: {
          online: { on: { OFFLINE: 'offline' } },
          offline: { on: { RECONNECT: 'reconnecting', ONLINE: 'online' } },
          reconnecting: {
            invoke: { src: 'ping', onDone: 'online', onError: 'offline' },
          },
        },
      },

      // -------------------- switch device ----------------------------------
      device: {
        initial: 'here',
        on: { SESSION_UPDATE: { guard: 'controlLost', target: '.here' } },
        states: {
          here: { on: { OPEN_SWITCH: 'menu' } },
          menu: {
            on: {
              CLOSE_SWITCH: 'here',
              SWITCH_TO_PHONE: 'qr',
              SWITCH_TO_COMPUTER: 'code',
            },
          },
          qr: {
            initial: 'preparing',
            on: { CLOSE_SWITCH: 'here' },
            states: {
              preparing: {
                invoke: {
                  src: 'handoffLink',
                  input: ({ context }) => ({ credentials: context.credentials }),
                  onDone: { target: 'ready', actions: assign({ handoffLink: ({ event }) => event.output }) },
                  onError: 'failed',
                },
              },
              ready: {},
              failed: { on: { RETRY: 'preparing' } },
            },
          },
          code: {
            initial: 'preparing',
            on: { CLOSE_SWITCH: 'here' },
            states: {
              preparing: {
                invoke: {
                  src: 'handoffCode',
                  input: ({ context }) => ({ credentials: context.credentials }),
                  onDone: { target: 'ready', actions: assign({ handoffCode: ({ event }) => event.output }) },
                  onError: 'failed',
                },
              },
              ready: { after: { codeTtl: 'expired' }, on: { NEW_CODE: 'preparing' } },
              expired: { on: { NEW_CODE: 'preparing' } },
              failed: { on: { RETRY: 'preparing' } },
            },
          },
        },
      },
    },
  });
}

export type KycMachine = ReturnType<typeof createKycMachine>;
