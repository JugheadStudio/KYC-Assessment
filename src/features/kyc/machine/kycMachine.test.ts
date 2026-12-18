import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';
import { createKycMachine } from './kycMachine';
import type { Api } from '@/lib/api';
import { ApiError, NetworkError } from '@/lib/api';
import type { SessionSummary } from '@/lib/types';

const summary = (over: Partial<SessionSummary> = {}): SessionSummary => ({
  id: 's1', status: 'in_progress', controller: 'desktop', phoneConnected: false, docType: null,
  docsDone: [], hasSelfie: false, faceMatched: false, processing: null, reference: null, createdAt: 0, ...over,
});

function fakeApi(over: Partial<Api> = {}): Api {
  return {
    createSession: vi.fn(async () => ({ sessionId: 's1', token: 't' })),
    getSession: vi.fn(async () => summary()),
    getSnapshot: vi.fn(async () => ({ ...summary(), docs: {}, selfie: null })),
    deleteSession: vi.fn(async () => ({ deleted: true as const })),
    uploadDocument: vi.fn(async (_c, i) => ({ side: i.side })),
    validateDocument: vi.fn(async () => ({ ok: true })),
    uploadSelfie: vi.fn(async () => ({ received: true as const })),
    matchFace: vi.fn(async () => ({ matched: true, score: 0.9 })),
    submit: vi.fn(async () => summary({ status: 'processing' })),
    createHandoffCode: vi.fn(async () => ({ code: '482913', expiresAt: Date.now() + 300000 })),
    createHandoffLink: vi.fn(async () => ({ secret: 'abc12345' })),
    connectPhone: vi.fn(),
    redeemCode: vi.fn(async () => ({ sessionId: 's1', token: 't2' })),
    takeControl: vi.fn(async () => ({ controller: 'desktop' })),
    ping: vi.fn(async () => undefined),
    ...over,
  } as Api;
}

const start = (api: Api, device: 'desktop' | 'phone' = 'phone') => {
  const actor = createActor(createKycMachine(api), { input: { device } });
  actor.start();
  return actor;
};
const journey = (a: ReturnType<typeof start>) => a.getSnapshot().value as Record<string, unknown>;

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => vi.useRealTimers());

async function toCapture(actor: ReturnType<typeof start>) {
  actor.send({ type: 'START' });
  await waitFor(actor, (s) => s.matches({ journey: { documentUpload: 'docType' } }));
  actor.send({ type: 'SELECT_DOC_TYPE', docType: 'national_id' });
  actor.send({ type: 'CONTINUE' });
  actor.send({ type: 'CAMERA_GRANTED' });
}

describe('kyc journey machine', () => {
  it('shows device selection only on desktop', async () => {
    const d = start(fakeApi(), 'desktop');
    d.send({ type: 'START' });
    await waitFor(d, (s) => s.matches({ journey: 'deviceSelection' }));
    const p = start(fakeApi(), 'phone');
    p.send({ type: 'START' });
    await waitFor(p, (s) => s.matches({ journey: { documentUpload: 'docType' } }));
  });

  it('asks for the back of a card but not of a passport', async () => {
    const actor = start(fakeApi());
    await toCapture(actor);
    actor.send({ type: 'PHOTO', image: 'front' });
    await waitFor(actor, (s) => s.matches({ journey: { documentUpload: 'live' } }) && s.context.side === 'back');
    expect(actor.getSnapshot().context.docs.front).toBe('front');

    const passport = start(fakeApi());
    passport.send({ type: 'START' });
    await waitFor(passport, (s) => s.matches({ journey: { documentUpload: 'docType' } }));
    passport.send({ type: 'SELECT_DOC_TYPE', docType: 'passport' });
    passport.send({ type: 'CONTINUE' });
    passport.send({ type: 'CAMERA_GRANTED' });
    passport.send({ type: 'PHOTO', image: 'page' });
    await waitFor(passport, (s) => s.matches({ journey: { selfieCapture: 'live' } }));
  });

  it('keeps a failed check inside the step and offers help after 3 failures', async () => {
    const api = fakeApi({ validateDocument: vi.fn(async () => ({ ok: false, failure: 'blurry' as const })) });
    const actor = start(api);
    await toCapture(actor);
    actor.send({ type: 'PHOTO', image: 'a' });
    await waitFor(actor, (s) => s.matches({ journey: { documentValidation: 'rejected' } }));
    expect(actor.getSnapshot().context.failure).toBe('blurry');
    actor.send({ type: 'RETAKE' });
    actor.send({ type: 'PHOTO', image: 'b' });
    await waitFor(actor, (s) => s.matches({ journey: { documentValidation: 'rejected' } }) && s.context.failedPhotos === 2);
    actor.send({ type: 'RETAKE' });
    actor.send({ type: 'PHOTO', image: 'c' });
    await waitFor(actor, (s) => s.matches({ journey: { documentUpload: 'help' } }));
  });

  it('retries a failed upload up to 3 times, then offers help', async () => {
    const api = fakeApi({ uploadDocument: vi.fn(async () => { throw new ApiError('upload_failed', 'x', 503); }) });
    const actor = start(api);
    await toCapture(actor);
    actor.send({ type: 'PHOTO', image: 'a' });
    for (let i = 0; i < 3; i++) {
      await waitFor(actor, (s) => s.matches({ journey: { documentUpload: 'uploadFailed' } }) && s.context.retries === i + 1);
      actor.send({ type: 'RETRY' });
    }
    await waitFor(actor, (s) => s.matches({ journey: { documentUpload: 'help' } }));
  });

  it('goes offline when a request never reaches the server', async () => {
    const api = fakeApi({ uploadDocument: vi.fn(async () => { throw new NetworkError(); }) });
    const actor = start(api);
    await toCapture(actor);
    actor.send({ type: 'PHOTO', image: 'a' });
    await waitFor(actor, (s) => s.matches({ network: 'offline' }));
    actor.send({ type: 'RECONNECT' });
    await waitFor(actor, (s) => s.matches({ network: 'online' }));
  });

  it('retaking the ID clears the selfie and face match', async () => {
    const actor = start(fakeApi());
    await toCapture(actor);
    actor.send({ type: 'PHOTO', image: 'f' });
    await waitFor(actor, (s) => s.context.side === 'back' && s.matches({ journey: { documentUpload: 'live' } }));
    actor.send({ type: 'PHOTO', image: 'b' });
    await waitFor(actor, (s) => s.matches({ journey: { selfieCapture: 'live' } }));
    actor.send({ type: 'PHOTO', image: 's' });
    await waitFor(actor, (s) => s.matches({ journey: 'livenessCheck' }));
    await vi.advanceTimersByTimeAsync(2400 + 800 + 2400 + 900);
    await waitFor(actor, (s) => s.matches({ journey: { faceMatch: 'matched' } }));
    actor.send({ type: 'NEXT' });
    expect(actor.getSnapshot().matches({ journey: 'review' })).toBe(true);
    actor.send({ type: 'EDIT_ID' });
    const c = actor.getSnapshot().context;
    expect(c.selfie).toBeNull();
    expect(c.faceMatch).toBeNull();
    expect(c.docs).toEqual({});
  });

  it('warns after 13 minutes idle and deletes everything after 15', async () => {
    const api = fakeApi();
    const actor = start(api);
    actor.send({ type: 'START' });
    await waitFor(actor, (s) => s.matches({ session: 'active' }));
    await vi.advanceTimersByTimeAsync(13 * 60_000 + 10);
    expect(actor.getSnapshot().matches({ session: 'warning' })).toBe(true);
    await vi.advanceTimersByTimeAsync(2 * 60_000 + 10);
    expect(actor.getSnapshot().matches({ session: 'expired' })).toBe(true);
    expect(api.deleteSession).toHaveBeenCalled();
  });

  it('activity resets the inactivity clock', async () => {
    const actor = start(fakeApi());
    actor.send({ type: 'START' });
    await waitFor(actor, (s) => s.matches({ session: 'active' }));
    await vi.advanceTimersByTimeAsync(12 * 60_000);
    actor.send({ type: 'ACTIVITY' });
    await vi.advanceTimersByTimeAsync(12 * 60_000);
    expect(actor.getSnapshot().matches({ session: 'active' })).toBe(true);
  });

  it('shows "continue on your other device" when the other device takes control, and resumes when control returns', async () => {
    const actor = start(fakeApi());
    await toCapture(actor);
    actor.send({ type: 'SESSION_UPDATE', summary: summary({ controller: 'phone' }) });
    expect(actor.getSnapshot().matches({ journey: { documentUpload: 'live' } })).toBe(true);
    actor.send({ type: 'SESSION_UPDATE', summary: summary({ controller: 'desktop' }) });
    expect(actor.getSnapshot().matches({ journey: 'remote' })).toBe(true);
    actor.send({ type: 'SESSION_UPDATE', summary: summary({ controller: 'phone' }) });
    await waitFor(actor, (s) => s.matches({ journey: { documentUpload: 'docType' } }));
  });

  it('keeps the waiting screen up to date while the other device makes progress', async () => {
    const actor = start(fakeApi());
    await toCapture(actor);
    actor.send({ type: 'SESSION_UPDATE', summary: summary({ controller: 'desktop' }) });
    actor.send({ type: 'SESSION_UPDATE', summary: summary({ controller: 'desktop', hasSelfie: true }) });
    expect(actor.getSnapshot().context.summary?.faceMatched).toBe(false);
    actor.send({ type: 'SESSION_UPDATE', summary: summary({ controller: 'desktop', hasSelfie: true, faceMatched: true }) });
    expect(actor.getSnapshot().matches({ journey: 'remote' })).toBe(true);
    expect(actor.getSnapshot().context.summary?.faceMatched).toBe(true);
  });

  it('desktop waits for the phone to connect after scanning the QR code', async () => {
    const actor = start(fakeApi(), 'desktop');
    actor.send({ type: 'START' });
    await waitFor(actor, (s) => s.matches({ journey: 'deviceSelection' }));
    actor.send({ type: 'USE_PHONE' });
    await waitFor(actor, (s) => s.matches({ journey: { mobileHandoff: 'waiting' } }));
    actor.send({ type: 'SESSION_UPDATE', summary: summary({ controller: 'phone', phoneConnected: true }) });
    expect(actor.getSnapshot().matches({ journey: 'remote' })).toBe(true);
  });

  it('desktop picks up from a phone code and resumes at the right step', async () => {
    const api = fakeApi({
      getSnapshot: vi.fn(async () => ({
        ...summary({ docType: 'national_id', docsDone: ['front', 'back'], hasSelfie: true, faceMatched: true }),
        docs: { front: 'f', back: 'b' }, selfie: 's',
      })),
    });
    const actor = start(api, 'desktop');
    actor.send({ type: 'START' });
    await waitFor(actor, (s) => s.matches({ journey: 'deviceSelection' }));
    actor.send({ type: 'OPEN_CODE_ENTRY' });
    actor.send({ type: 'SUBMIT_CODE', code: '482913' });
    await waitFor(actor, (s) => s.matches({ journey: 'review' }));
  });

  it('surfaces a wrong code without leaving the entry screen', async () => {
    const api = fakeApi({ redeemCode: vi.fn(async () => { throw new ApiError('code_invalid', 'no', 422); }) });
    const actor = start(api, 'desktop');
    actor.send({ type: 'START' });
    await waitFor(actor, (s) => s.matches({ journey: 'deviceSelection' }));
    actor.send({ type: 'OPEN_CODE_ENTRY' });
    actor.send({ type: 'SUBMIT_CODE', code: '000000' });
    await waitFor(actor, (s) => s.matches({ journey: { deviceSelection: 'enteringCode' } }) && s.context.codeError === 'code_invalid');
  });
});
