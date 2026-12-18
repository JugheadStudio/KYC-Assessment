import 'server-only';
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { getStore } from './store';
import { HttpError } from './http';
import type { CheckFailure, Device, DocType, SessionSummary, SessionStatus, Side, Snapshot } from '@/lib/types';
import { sidesFor } from '@/lib/types';

/** The session (and every image in it) is deleted after this long. */
export const SESSION_TTL_S = 20 * 60;
export const CODE_TTL_S = 5 * 60;
export const MAX_CODE_ATTEMPTS = 5;

/** Failure scenarios a reviewer can switch on with ?demo=blurry,expired,... */
export const DEMO_FLAGS = ['blurry', 'expired', 'uploadfail', 'nomatch', 'reject', 'slow'] as const;
export type DemoFlag = (typeof DEMO_FLAGS)[number];

/** Photos live under their own keys (see saveImage): one value per photo keeps every write small. */
interface StoredDoc {
  validated: boolean;
}

export type ImageName = Side | 'selfie';

interface SessionRecord {
  id: string;
  /** One token per device, stored hashed-ish. A device that loses control keeps read access. */
  tokens: Partial<Record<Device, string>>;
  /** One-time secret carried in the QR link fragment. */
  linkSecret: string | null;
  createdAt: number;
  controller: Device | null;
  phoneConnected: boolean;
  docType: DocType | null;
  docs: Partial<Record<Side, StoredDoc>>;
  hasSelfie: boolean;
  faceMatched: boolean;
  submittedAt: number | null;
  demo: DemoFlag[];
  /** Demo failures fire once so a retry succeeds. */
  demoSpent: DemoFlag[];
  reference: string | null;
}

const key = (id: string) => `session:${id}`;
const imageKey = (id: string, name: ImageName) => `image:${id}:${name}`;
/** Photos outlive nothing: a little longer than the session, never forever. */
const IMAGE_TTL_S = 30 * 60;
const codeKey = (code: string) => `code:${code}`;

const hash = (text: string) => {
  // Tokens are 32 random bytes, so a fast hash is enough. Not a password.
  return Buffer.from(text).toString('base64url');
};

function same(left: string, right: string) {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export async function createSession(demo: string[], device: Device) {
  const id = randomBytes(9).toString('base64url');
  const token = randomBytes(32).toString('base64url');
  const record: SessionRecord = {
    id,
    tokens: { [device]: hash(token) },
    linkSecret: null,
    createdAt: Date.now(),
    controller: device,
    phoneConnected: false,
    docType: null,
    docs: {},
    hasSelfie: false,
    faceMatched: false,
    submittedAt: null,
    demo: demo.filter((d): d is DemoFlag => (DEMO_FLAGS as readonly string[]).includes(d)),
    demoSpent: [],
    reference: null,
  };
  await getStore().set(key(id), record, SESSION_TTL_S);
  return { id, token };
}

export async function loadSession(id: string, token: string | null): Promise<SessionRecord> {
  const record = await getStore().get<SessionRecord>(key(id));
  if (!record) throw new HttpError('session_expired', 'This session has ended. Please start again.');
  const ok = !!token && Object.values(record.tokens).some((stored) => !!stored && same(stored, hash(token)));
  if (!ok) throw new HttpError('unauthorized', 'Not allowed');
  return record;
}

/** Give a device its own token. Replaces any earlier token for that device. */
export function issueToken(session: SessionRecord, device: Device) {
  const token = randomBytes(32).toString('base64url');
  session.tokens[device] = hash(token);
  return token;
}

/** One-time secret for the QR link. Opening the link on a phone swaps it for a phone token. */
export function issueLinkSecret(session: SessionRecord) {
  session.linkSecret = randomBytes(18).toString('base64url');
  return session.linkSecret;
}

export function consumeLinkSecret(session: SessionRecord, secret: string) {
  if (!session.linkSecret || !same(session.linkSecret, secret)) throw new HttpError('unauthorized', 'This link has expired. Scan a new code.');
  session.linkSecret = null;
}

/** Persist while keeping the original expiry window rolling from last activity. */
export const saveSession = (session: SessionRecord) => getStore().set(key(session.id), session, SESSION_TTL_S);

export const saveImage = (id: string, name: ImageName, dataUrl: string) => getStore().set(imageKey(id, name), dataUrl, IMAGE_TTL_S);
export const loadImage = (id: string, name: ImageName) => getStore().get<string>(imageKey(id, name));
export const deleteImage = (id: string, name: ImageName) => getStore().del(imageKey(id, name));

export async function deleteSession(id: string) {
  const names: ImageName[] = ['front', 'back', 'selfie'];
  await Promise.all([getStore().del(key(id)), ...names.map((name) => deleteImage(id, name))]);
}

/** True the first time a demo flag is hit, false afterwards. */
export function spendDemo(session: SessionRecord, flag: DemoFlag) {
  if (!session.demo.includes(flag) || session.demoSpent.includes(flag)) return false;
  session.demoSpent.push(flag);
  return true;
}


// ---- derived status -------------------------------------------------------

const PROCESSING_MS = 6000;
const SLOW_PROCESSING_MS = 24000;

export function statusOf(session: SessionRecord, now = Date.now()): Pick<SessionSummary, 'status' | 'processing'> {
  if (!session.submittedAt) return { status: 'in_progress', processing: null };
  const elapsed = now - session.submittedAt;
  const total = session.demo.includes('slow') ? SLOW_PROCESSING_MS : PROCESSING_MS;
  if (elapsed >= total) {
    const status: SessionStatus = session.demo.includes('reject') ? 'rejected' : 'verified';
    return { status, processing: null };
  }
  const stage = elapsed < total * 0.25 ? 'received' : elapsed < total * 0.7 ? 'checking' : 'preparing';
  return { status: 'processing', processing: { stage, slow: elapsed > 12000 } };
}

export function summarise(session: SessionRecord): SessionSummary {
  const { status, processing } = statusOf(session);
  return {
    id: session.id,
    status,
    processing,
    controller: session.controller,
    phoneConnected: session.phoneConnected,
    docType: session.docType,
    docsDone: (Object.keys(session.docs) as Side[]).filter((side) => session.docs[side]?.validated),
    hasSelfie: session.hasSelfie,
    faceMatched: session.faceMatched,
    reference: status === 'verified' || status === 'rejected' ? session.reference : null,
    createdAt: session.createdAt,
  };
}

export async function snapshot(session: SessionRecord): Promise<Snapshot> {
  const docs: Snapshot['docs'] = {};
  const sides = (['front', 'back'] as Side[]).filter((side) => session.docs[side]?.validated);
  const [selfie, ...images] = await Promise.all([
    session.hasSelfie ? loadImage(session.id, 'selfie') : Promise.resolve(null),
    ...sides.map((side) => loadImage(session.id, side)),
  ]);
  sides.forEach((side, index) => {
    const image = images[index];
    if (image) docs[side] = image;
  });
  return { ...summarise(session), docs, selfie: selfie ?? null };
}


// ---- mock "services" ------------------------------------------------------

export function mockValidate(session: SessionRecord, side: Side): { ok: boolean; failure?: CheckFailure } {
  if (side === 'front' && spendDemo(session, 'blurry')) return { ok: false, failure: 'blurry' };
  if (side === 'front' && spendDemo(session, 'expired')) return { ok: false, failure: 'expired' };
  return { ok: true };
}

export function mockFaceMatch(session: SessionRecord) {
  if (spendDemo(session, 'nomatch')) return { matched: false, score: 0.31 };
  return { matched: true, score: 0.94 };
}

export function markSubmitted(session: SessionRecord) {
  if (!session.docType || !sidesFor(session.docType).every((side) => session.docs[side]?.validated) || !session.hasSelfie || !session.faceMatched) {
    throw new HttpError('bad_request', 'The journey is not complete yet');
  }
  if (!session.submittedAt) {
    session.submittedAt = Date.now();
    session.reference = `KYC-${randomInt(100000, 999999)}`;
  }
}


// ---- handoff codes --------------------------------------------------------

interface CodeRecord {
  sessionId: string;
  attempts: number;
}

export async function createHandoffCode(session: SessionRecord) {
  const store = getStore();
  // A new code cancels the old one.
  const previous = await store.get<string>(`sessioncode:${session.id}`);
  if (previous) await store.del(codeKey(previous));
  let code = '';
  do {
    code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  } while (await store.get(codeKey(code)));
  await store.set(codeKey(code), { sessionId: session.id, attempts: 0 } satisfies CodeRecord, CODE_TTL_S);
  await store.set(`sessioncode:${session.id}`, code, CODE_TTL_S);
  return { code, expiresAt: Date.now() + CODE_TTL_S * 1000 };
}

export async function redeemCode(code: string, clientKey: string) {
  const store = getStore();
  // Rate limit wrong guesses per client so a 6-digit code cannot be brute-forced.
  const failures = await store.incr(`redeemfail:${clientKey}`, 60);
  if (failures > 8) throw new HttpError('rate_limited', 'Too many attempts. Wait a minute and try again.');
  const rec = await store.get<CodeRecord>(codeKey(code));
  if (!rec) throw new HttpError('code_invalid', 'That code isn’t right or has expired.');
  if (rec.attempts >= MAX_CODE_ATTEMPTS) throw new HttpError('rate_limited', 'Too many attempts. Get a new code.');
  const session = await getStore().get<SessionRecord>(key(rec.sessionId));
  if (!session) throw new HttpError('session_expired', 'This session has ended. Please start again.');
  await store.del(codeKey(code));
  await store.del(`sessioncode:${rec.sessionId}`);
  await store.del(`redeemfail:${clientKey}`);
  // The computer gets its own token and takes control. The phone keeps its token so it can see it has been replaced.
  const token = issueToken(session, 'desktop');
  session.controller = 'desktop';
  await saveSession(session);
  return { session, token };
}

/** For the one endpoint a device calls before it has any token (the QR link). */
export async function loadSessionUnauthenticated(id: string): Promise<SessionRecord> {
  const record = await getStore().get<SessionRecord>(key(id));
  if (!record) throw new HttpError('session_expired', 'This session has ended. Please start again.');
  return record;
}
