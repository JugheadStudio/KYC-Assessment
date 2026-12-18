/** Types shared by the mock API (server) and the client. */

export const DOC_TYPES = ['passport', 'national_id', 'drivers_licence'] as const;
export type DocType = (typeof DOC_TYPES)[number];
export type Side = 'front' | 'back';
export type Device = 'desktop' | 'phone';

/** Why a photo was rejected at upload time. */
export type CheckFailure = 'blurry' | 'glare' | 'expired' | 'wrong_side' | 'unreadable';

export const DOC_LABEL: Record<DocType, string> = {
  passport: 'Passport',
  national_id: 'National ID card',
  drivers_licence: 'Driver’s licence',
};

/** Passports only have a photo page. Cards have a front and a back. */
export const sidesFor = (docType: DocType): Side[] =>
  docType === 'passport' ? ['front'] : ['front', 'back'];

/** Lifecycle of a session as seen by the status endpoint. */
export type SessionStatus =
  | 'in_progress'
  | 'processing'
  | 'verified'
  | 'rejected'
  | 'error';

export interface SessionSummary {
  id: string;
  status: SessionStatus;
  /** Which device currently drives the journey. */
  controller: Device | null;
  phoneConnected: boolean;
  docType: DocType | null;
  docsDone: Side[];
  hasSelfie: boolean;
  faceMatched: boolean;
  /** Filled while processing, so the UI can show real progress. */
  processing: { stage: 'received' | 'checking' | 'preparing'; slow: boolean } | null;
  reference: string | null;
  /** ms epoch */
  createdAt: number;
}

export interface Snapshot extends SessionSummary {
  docs: Partial<Record<Side, string>>;
  selfie: string | null;
}

export interface CreateSessionResponse {
  sessionId: string;
  token: string;
}

export interface DocumentUploadResponse {
  side: Side;
}

export interface DocumentValidationResponse {
  ok: boolean;
  failure?: CheckFailure;
}

export interface FaceMatchResponse {
  matched: boolean;
  /** 0..1 similarity from the mock matcher. */
  score: number;
}

export interface HandoffCodeResponse {
  code: string;
  /** ms epoch */
  expiresAt: number;
}

export interface RedeemResponse {
  sessionId: string;
  token: string;
}

export type ApiErrorCode =
  | 'unauthorized'
  | 'not_found'
  | 'bad_request'
  | 'rate_limited'
  | 'code_invalid'
  | 'code_expired'
  | 'upload_failed'
  | 'session_expired'
  | 'server_error';

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string };
}
