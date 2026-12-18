# Architecture

Digital KYC Journey: Next.js (App Router), React, TypeScript, Tailwind, XState, React Query. About two pages.

## 1. Structure

The code is split by responsibility, not by file type:

- `src/components/ui` holds basic building blocks with variants (Button, Heading, Chip). `components/common` holds reusable pieces built from them (Dialog, SelectableCard), and `components/layout` the page shells. Nothing in these folders knows about KYC.
- `src/features/kyc` is the product: `machine/` (the XState machine and its tests), `screens/` (one component per step), `components/` (camera, QR, review card), `copy.ts` (all wording) and `hooks.ts` (polling, online/offline, activity).
- `src/lib` is the browser-side toolbox (typed API client, camera hook, image compression). `src/server` is the mock backend (store, session rules, validation) and is marked `server-only`, so it can't be bundled into the client.
- `src/app` contains the routes: the journey (`/`), the phone entry page (`/mobile/[id]`), the status page (`/status/[id]`) and the mock API (`/api/*`).

Screens are thin. They receive the machine's state and a `send` function, render, and send events. They contain no flow logic.

## 2. State management

**XState owns the journey.** One parallel machine has four regions:

| Region | Responsibility |
| --- | --- |
| `journey` | The 11 workflow states (idle, device selection, document upload, document validation, selfie capture, liveness check, face match, review, processing, complete, error), with sub-states such as camera permission, live, uploading, upload failed and help |
| `session` | Inactivity timer: active, warning at 13 min, expired at 15 min |
| `network` | Online, offline, reconnecting |
| `device` | The "Switch device" panel: QR and code flows |

Keeping them in one machine lets cross-cutting rules live in one place. Going offline pauses the flow, a timeout overrides every step, and retries are counted by the same context. The API client is injected through `createKycMachine(api)`, so the tests run the whole machine against a fake API with fake timers (12 tests: retries, offline and reconnect, timeout, device handoff, retake rules).

**React Query owns server state.** A single query polls `GET /sessions/:id` (every 2.5 s, 1.5 s while processing or when another device is controlling) with backoff on errors. Each result is forwarded to the machine as a `SESSION_UPDATE` event. The machine, not the component, decides what an update means: the phone connected, control moved to the other device, or the result is ready.

**Why not Zustand or Redux.** The brief lists them as preferred. Here they would hold a copy of data that already has an owner, so the machine's context is the one client store and React Query is the one server cache. Components read the machine with `@xstate/react`.

## 3. QR and device handoff

A session has a single *controller* at a time, either `desktop` or `phone`, and a bearer token per device.

**Computer to phone (QR).**
1. The computer asks for a link: `POST /sessions/:id/handoff-link` returns a one-time secret.
2. The QR code encodes `https://host/mobile/<sessionId>#<secret>`. The secret is in the URL fragment, so it is never sent to a server, logged by a proxy or put in a Referer header.
3. The phone page reads the fragment, calls `POST /sessions/:id/connect` and receives its own token. It then removes the fragment from the address bar.
4. The secret is single-use. A used or old link answers "expired".
5. The computer is polling, sees the phone connect and shows "Continue on your phone". Control passes to the phone, which picks up at the current step with the data already uploaded.

**Phone to computer (code).** The phone calls `POST /sessions/:id/handoff-code` and shows a 6-digit code that is valid for 5 minutes and single-use. A new code cancels the previous one. On the computer, "Continue from mobile" opens a code dialog that calls `POST /handoff/redeem`, which returns session credentials. Redeeming is rate-limited per client (more than 8 failures a minute returns 429).

**Taking control back.** Either device can call `POST /sessions/:id/take-control`. The other device's poll shows it lost control and the machine moves it to a "Continue on your other device" screen, so two devices never edit the same step at once.

## 4. Security

Treat this as a mock with production-shaped decisions:

- **Tokens:** the server stores only hashed device tokens and compares them in constant time (`timingSafeEqual`). Every session route except the two handoff entry points requires a valid token.
- **Link secrets in the fragment**, single-use, and removed from the URL after use.
- **Handoff codes:** short life, single-use, rate-limited, one active code per session.
- **Data minimisation:** photos are held only in the session record, which expires after 20 minutes. A client timeout calls `DELETE /sessions/:id`, and "start again" begins a fresh session. Nothing is written to local storage.
- **Input validation:** zod validates every request body, including image data URLs, with size limits.
- **Headers:** `nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` and `Permissions-Policy: camera=(self)`.
- **Errors:** routes return typed error codes (`ApiErrorCode`) without internal detail; the client maps codes to user-facing copy.

**Not covered by the mock, and needed in production:** real document and liveness vendors, pre-signed uploads to encrypted object storage, server-side retention and audit policy, rate limiting at the edge, CSRF and origin checks if cookies were used, and a proper consent and privacy record.

## 5. Resilience

| Failure | Handling |
| --- | --- |
| Camera denied | Dedicated screen with Try again. ID photos can be uploaded from files; the selfie can't, so it offers switching device |
| Upload failure | Retry up to 3 times, then a help view (retry, upload, switch device) |
| Verification failure | Reason shown on the step, retake, help after 3 |
| Network loss | Offline screen on the browser event or a network error. Resumes at the same step on reconnect |
| Timeout | Warning at 13 min, delete everything at 15 min |
