# Digital KYC Journey

**Live demo:** https://kyc-assessment.vercel.app/

A front-end take-home: a responsive identity-verification flow where the user picks an ID, photographs it, takes a selfie, passes a (mock) liveness check, sees a (mock) face match, reviews, submits and watches the result come in. It works on desktop, tablet and mobile, and the user can hand the journey off between devices at any step.

All backend behaviour is mocked with Next.js route handlers, so there is nothing else to run.

## Quick start

Requires Node 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` (strict mode) |
| `npm run lint` | ESLint |
| `npm test` | Vitest: state machine tests |

The camera needs a secure origin. `localhost` counts, a plain `http://192.168…` address does not. To try the mobile side on a real phone, deploy it (see below) or use an HTTPS tunnel.

## Trying the failure paths

On the start screen, open **Demo scenarios** and switch on any of these before pressing Start. Each failure happens once, so pressing Retry afterwards succeeds. The choice lives in memory only, so a reload clears it. The same flags also work in the URL: `/?demo=blurry,nomatch`.

| Flag | What happens |
| --- | --- |
| `blurry` | The first document photo fails the quality check |
| `expired` | The first document photo is rejected as expired |
| `uploadfail` | The first upload fails (network-style error) |
| `nomatch` | The first face match fails |
| `reject` | Everything passes, but the final result is "not verified" |
| `slow` | Final processing takes about 24 seconds instead of 6 |

Other situations can be triggered by hand: block the camera in the browser to see the permission-denied screen, switch off the network to see the offline screen, or leave the tab idle for 13 minutes to see the timeout warning.

## What is covered from the brief

| Requirement | Where |
| --- | --- |
| Start screen with time estimate and requirements | `screens/StartScreen` |
| Device selection (this device or phone via QR) | `screens/DeviceChoiceScreen`, `QrScreen` |
| QR mobile handoff | `/mobile/[id]` page, `handoff-link` and `connect` API routes |
| Document capture: passport, national ID, driver's licence | `screens/DocTypeScreen`, `DocumentScreens`, `CameraView` |
| Document validation with success and failure states | `documents/validate` route, `DocumentScreens` |
| Selfie capture | `screens/SelfieScreens` |
| Mock liveness | `LivenessRing`, see "Mocked on purpose" |
| Mock face match | `face-match` route, `FaceMatchGraphic` |
| Verification status tracking | Processing screen, `/status/[id]` page |
| Review and submit | `screens/ReviewScreen` |
| Workflow states (Idle … Error) | `machine/kycMachine.ts` |
| Mock APIs (session, document, selfie, face match, status) | `src/app/api/*` |
| Camera denial, upload failure, verification failure, network loss, timeout | all handled, see below |

### Resilience

- **Camera denied:** a dedicated screen explains how to allow it, offers Try again and, for the ID, "Upload a photo instead". For the selfie it offers to continue on another device, since a selfie needs a live camera.
- **Upload failure:** the screen keeps the user's place and offers Retry. After 3 failed attempts the help view offers retry, upload from files, or switching device.
- **Verification failure:** a rejected photo names the reason (blurry, expired, and so on) and the user retakes it. After 3 failed photos the help view appears. A failed face match offers a retake; a final "not verified" result has its own screen.
- **Network interruption:** the browser's online/offline events and failed requests move the app to an Offline screen. On reconnect the user returns to the same step.
- **Session timeout:** 15 minutes without activity. A warning with a countdown appears at 13 minutes. If the user doesn't continue, everything is deleted.

### Accessibility

Keyboard operable throughout, with arrow keys for choice cards. Focus moves to the new screen's heading on every step change and returns to the opener when a dialog closes. Dialogs are native `<dialog>` elements. There is a skip link, `aria-live` regions for status changes, labelled controls and icon buttons, visible focus rings and a reduced-motion setting. An automated axe-core scan of every screen at desktop, tablet and phone sizes reported no violations. It has not been tested with a real screen reader.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js (App Router) with React and TypeScript in strict mode |
| Styling | Tailwind CSS v4, design tokens as CSS variables |
| Journey state | XState v5 |
| Server state | TanStack React Query |
| Validation | zod, shared by every API route |
| Variants | class-variance-authority |
| Tests | Vitest |

## Project structure

```
src/
  app/                  Pages and the mock API
    api/                Route handlers (/api/sessions, /api/handoff/redeem, …)
    mobile/[id]/        Where the phone lands after scanning the QR code
    status/[id]/        "Close and check later" status page
  components/
    ui/                 Basic building blocks with variants: Button, Heading, Text, Chip…
    common/             Reusable pieces built from them: Dialog, TitleBlock, SelectableCard, RadioGroup…
    layout/             Page shells: AppFrame, StepScreen, CenteredScreen
  features/kyc/
    machine/            The XState machine, its constants and tests
    screens/            One file per step
    components/         Pieces only the KYC flow uses: CameraView, QrCode, ReviewCard…
    copy.ts             All user-facing wording and failure messages
    hooks.ts            Polling, online/offline, activity tracking
  lib/                  API client, camera, image compression, device detection, types
  server/               Mock backend: store, session logic, validation rules
ARCHITECTURE.md        Two-page architecture note
```

## Assumptions

- **Nothing is kept before submit.** Photos live in the browser and in the server's short-lived session. A timeout deletes the session and everything in it, and "start again" begins a fresh one. There is no "resume later" or "save for later", so no sensitive data is stored.
- **Timeout:** 15 minutes of inactivity, warning at 13, with a 2-minute grace period. Server sessions expire after 20 minutes.
- **Three tries** for any one upload or check before the help view appears.
- **Photo checks (blur, expiry) run at upload.** There is no separate preview step: the user sees the result straight away and retakes if needed.
- **Retaking an ID clears the selfie and face match**, since those were compared against the old photo.
- **Passport is one photo** (photo page only); cards and licences need front and back.
- **Time estimate** ("about 3 minutes") is placeholder copy.
- **A phone is detected by `pointer: coarse`.** A phone gets the camera-first flow; a computer is offered the phone handoff first.
- **One device controls the journey at a time.** Whichever device the user is on can take over at any step; the other one shows a short "continue on your other device" screen.

## Mocked on purpose

- **Liveness:** the user is asked to look left and then right while a ring fills. The step passes after a fixed time and analyses nothing. A real service (for example AWS Rekognition Face Liveness or Onfido) would replace it.
- **Document validation and face match:** the server returns pass or fail from the demo flags above, never from the image content.
- **Backend:** route handlers with an in-memory store, or Upstash Redis when configured.

## Trade-offs

- **No Zustand or Redux.** The brief lists them as preferred, and allows alternatives. XState already owns everything that is *the journey* (step, retries, timers, device handoff, errors), and React Query owns everything that is *the server* (polling status). A third global store would only hold copies of those two. The machine's context is read by components through `@xstate/react`, which gives the same single source of truth with fewer moving parts.
- **One parallel machine, not several.** Journey, session timeout, network and device-switch panel are four regions of one machine, so rules like "a timeout wins over everything" are written in one place and can be tested together.
- **Polling, not websockets.** Status polling (about every 2.5 s, or 1.5 s while processing and during a handoff) is simple, works on serverless hosting and is good enough for a mock. It would become server-sent events or websockets in production.
- **Images as compressed JPEG data URLs.** Photos are resized to 1280 px on the long edge (quality 0.82) in the browser and sent as JSON. It keeps the mock API simple; production would use pre-signed uploads to object storage.
- **Copy lives in one file** (`copy.ts`) so wording changes, and later translation, touch one place.

## Known limitations

- Not tested on real tablets or with a screen reader.
- English only.
- The mock backend does no real image analysis, and the in-memory store resets when the server restarts.
- A single process cannot share sessions across serverless instances, so on Vercel the Upstash store is required.
- Camera capture uses the browser's `getUserMedia`; browsers without it can upload the ID photos from files, but the selfie always needs a live camera (continue on another device if there isn't one).
- Test coverage focuses on the state machine (12 tests). The API routes and components are covered by manual and scripted browser runs, not unit tests.

## Deploying to Vercel

1. Import the repository into Vercel. No build settings are needed.
2. Add an Upstash Redis database from the Vercel Marketplace and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (see `.env.example`). The integration may name them `KV_REST_API_URL` and `KV_REST_API_TOKEN` instead, and the app accepts those too. Without a shared store, the computer and the phone would reach different server instances and the handoff would fail.
3. Turn off Deployment Protection for the demo (or use the production URL), otherwise a phone scanning the QR code lands on Vercel's login page.

The QR link is built from the address the page was opened on, so no base-URL setting is needed.
