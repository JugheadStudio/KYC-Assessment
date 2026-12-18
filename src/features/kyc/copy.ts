import type { CheckFailure, DocType } from '@/lib/types';

/** Every user-facing string that is reused across screens. One place to review the tone of voice. */
export const copy = {
  start: {
    title: 'Verify your identity',
    subtitle: 'About 3 minutes. Have your ID ready.',
    requirements: ['A passport, national ID or driver’s licence', 'A phone or computer with a camera', 'A well-lit space'],
    privacy: 'Your photos are only used to verify your identity and are deleted if you stop.',
  },
  capture: {
    docFront: (t: DocType | null) => (t === 'passport' ? 'Photo page of your passport' : 'Front of your ID'),
    docBack: 'Back of your ID',
    docHint: 'Fit all four corners in the frame and avoid glare',
    selfie: 'Take a selfie',
    selfieHint: 'Look straight at the camera in good light',
  },
  failures: {
    blurry: { title: 'Photo is blurry', hint: 'Hold your device steady and tap the card to focus.' },
    glare: { title: 'Too much glare', hint: 'Tilt the card slightly to avoid reflections.' },
    expired: { title: 'This ID has expired', hint: 'We can only accept documents that are still valid.' },
    wrong_side: { title: 'That’s the wrong side', hint: 'Check which side we asked for and try again.' },
    unreadable: { title: 'We can’t read this photo', hint: 'Make sure all four corners are in the frame.' },
  } satisfies Record<CheckFailure, { title: string; hint: string }>,
  offline: { title: 'You’re offline', subtitle: 'Reconnect to continue' },
  support: 'support@example.com',
} as const;
