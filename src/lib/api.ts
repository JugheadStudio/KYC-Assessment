import type {
  ApiErrorBody,
  ApiErrorCode,
  CreateSessionResponse,
  DocType,
  DocumentUploadResponse,
  Device,
  DocumentValidationResponse,
  FaceMatchResponse,
  HandoffCodeResponse,
  RedeemResponse,
  SessionSummary,
  Side,
  Snapshot,
} from './types';

/** The server answered with an error. */
export class ApiError extends Error {
  constructor(public code: ApiErrorCode, message: string, public status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

/** The request never reached the server (offline, DNS, dropped connection). */
export class NetworkError extends Error {
  constructor() {
    super('Network request failed');
    this.name = 'NetworkError';
  }
}

export interface Credentials {
  sessionId: string;
  token: string;
}

async function request<T>(path: string, init: RequestInit & { token?: string; json?: unknown } = {}): Promise<T> {
  const { token, json, headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...rest,
      cache: 'no-store',
      headers: {
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch {
    throw new NetworkError();
  }
  if (response.status === 204) return undefined as T;
  const data = (await response.json().catch(() => null)) as T | ApiErrorBody | null;
  if (!response.ok) {
    const err = (data as ApiErrorBody | null)?.error;
    throw new ApiError(err?.code ?? 'server_error', err?.message ?? 'Something went wrong', response.status);
  }
  return data as T;
}

const post = <T>(credentials: Credentials, path: string, json: unknown = {}) =>
  request<T>(`/sessions/${credentials.sessionId}${path}`, { method: 'POST', token: credentials.token, json });

/** The mock backend, one function per endpoint. */
export const api = {
  createSession: (demo: string[], device: Device) =>
    request<CreateSessionResponse>('/sessions', { method: 'POST', json: { demo, device } }),
  getSession: (credentials: Credentials) => request<SessionSummary>(`/sessions/${credentials.sessionId}`, { token: credentials.token }),
  getSnapshot: (credentials: Credentials) => request<Snapshot>(`/sessions/${credentials.sessionId}/snapshot`, { token: credentials.token }),
  deleteSession: (credentials: Credentials) => request<{ deleted: true }>(`/sessions/${credentials.sessionId}`, { method: 'DELETE', token: credentials.token }),
  uploadDocument: (credentials: Credentials, input: { docType: DocType; side: Side; image: string }) =>
    post<DocumentUploadResponse>(credentials, '/documents', input),
  validateDocument: (credentials: Credentials, side: Side) => post<DocumentValidationResponse>(credentials, '/documents/validate', { side }),
  uploadSelfie: (credentials: Credentials, image: string) => post<{ received: true }>(credentials, '/selfie', { image }),
  matchFace: (credentials: Credentials) => post<FaceMatchResponse>(credentials, '/face-match'),
  submit: (credentials: Credentials) => post<SessionSummary>(credentials, '/submit'),
  createHandoffCode: (credentials: Credentials) => post<HandoffCodeResponse>(credentials, '/handoff-code'),
  createHandoffLink: (credentials: Credentials) => post<{ secret: string }>(credentials, '/handoff-link'),
  connectPhone: (sessionId: string, secret: string) =>
    request<RedeemResponse>(`/sessions/${sessionId}/connect`, { method: 'POST', json: { secret } }),
  redeemCode: (code: string) => request<RedeemResponse>('/handoff/redeem', { method: 'POST', json: { code } }),
  takeControl: (credentials: Credentials, device: 'desktop' | 'phone') => post<{ controller: string }>(credentials, '/take-control', { device }),
  ping: () => request<void>('/health'),
};

export type Api = typeof api;
