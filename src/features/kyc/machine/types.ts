import type {
  ApiErrorCode,
  CheckFailure,
  Device,
  DocType,
  FaceMatchResponse,
  HandoffCodeResponse,
  SessionSummary,
  Side,
} from '@/lib/types';
import type { Credentials } from '@/lib/api';

export type CameraPermission = 'unknown' | 'granted' | 'denied';

export interface KycContext {
  credentials: Credentials | null;
  /** What this browser is: decides whether the "pick a device" step shows. */
  device: Device;
  demo: string[];
  docType: DocType | null;
  /** Side being captured right now. */
  side: Side;
  /** Photos that passed their check. */
  docs: Partial<Record<Side, string>>;
  /** Photo waiting for upload / validation. */
  pending: string | null;
  selfie: string | null;
  faceMatch: FaceMatchResponse | null;
  failure: CheckFailure | null;
  /** Photos in a row that failed their check. At 3 we offer help. */
  failedPhotos: number;
  /** Upload retries for the current photo. */
  retries: number;
  camera: CameraPermission;
  handoffCode: HandoffCodeResponse | null;
  handoffLink: string | null;
  codeError: ApiErrorCode | null;
  summary: SessionSummary | null;
  errorMessage: string | null;
}

export type KycEvent =
  | { type: 'START' }
  | { type: 'BACK' }
  | { type: 'SELECT_DOC_TYPE'; docType: DocType }
  | { type: 'CONTINUE' }
  | { type: 'USE_THIS_DEVICE' }
  | { type: 'USE_PHONE' }
  | { type: 'CANCEL' }
  | { type: 'OPEN_CODE_ENTRY' }
  | { type: 'CLOSE_CODE_ENTRY' }
  | { type: 'SUBMIT_CODE'; code: string }
  | { type: 'ALLOW_CAMERA' }
  | { type: 'CAMERA_GRANTED' }
  | { type: 'CAMERA_DENIED' }
  | { type: 'PHOTO'; image: string }
  | { type: 'RETAKE' }
  | { type: 'RETRY' }
  | { type: 'TRY_AGAIN' }
  | { type: 'NEXT' }
  | { type: 'RETAKE_SELFIE' }
  | { type: 'RETAKE_ID' }
  | { type: 'EDIT_ID' }
  | { type: 'EDIT_SELFIE' }
  | { type: 'SUBMIT' }
  | { type: 'SESSION_UPDATE'; summary: SessionSummary }
  | { type: 'TAKE_BACK' }
  | { type: 'START_AGAIN' }
  // session timeout
  | { type: 'ACTIVITY' }
  | { type: 'CONTINUE_SESSION' }
  | { type: 'DELETE_AND_EXIT' }
  | { type: 'SUBMITTED' }
  // network
  | { type: 'OFFLINE' }
  | { type: 'ONLINE' }
  | { type: 'RECONNECT' }
  // switch device
  | { type: 'OPEN_SWITCH' }
  | { type: 'CLOSE_SWITCH' }
  | { type: 'SWITCH_TO_PHONE' }
  | { type: 'SWITCH_TO_COMPUTER' }
  | { type: 'NEW_CODE' };

export interface KycInput {
  device: Device;
  demo?: string[];
  /** Set on the phone (QR link) so the machine starts by loading the session. */
  credentials?: Credentials;
}
