'use client';
import { useState } from 'react';
import { Button, Heading, Text } from '@/components/ui';
import { Dialog, OtpInput } from '@/components/common';
import type { ApiErrorCode } from '@/lib/types';
import type { ScreenProps } from './types';

const MESSAGES: Partial<Record<ApiErrorCode, string>> = {
  code_invalid: 'That code isn’t right or has expired. Check it and try again.',
  code_expired: 'That code has expired. Get a new one on your phone.',
  rate_limited: 'Too many attempts. Wait a minute, or get a new code on your phone.',
  session_expired: 'That session has ended. Start again on your phone.',
};

/** Computer side of "continue from mobile": type the 6-digit code shown on the phone. */
export function CodeEntryDialog({ open, busy, error, send }: { open: boolean; busy: boolean; error: ApiErrorCode | null; send: ScreenProps['send'] }) {
  const [code, setCode] = useState('');
  // Clear the field when a new error arrives or the dialog closes (adjusting state while rendering, per React docs).
  const [prev, setPrev] = useState({ error, open });
  if (prev.error !== error || prev.open !== open) {
    setPrev({ error, open });
    if ((error && prev.error !== error) || !open) setCode('');
  }

  const submit = (value: string) => value.length === 6 && !busy && send({ type: 'SUBMIT_CODE', code: value });

  return (
    <Dialog open={open || busy} label="Continue from mobile" onClose={() => send({ type: 'CLOSE_CODE_ENTRY' })}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit(code);
        }}
      >
        <div className="flex flex-col gap-1.5 text-center">
          <Heading as="h2" size="title">
            Continue from mobile
          </Heading>
          <Text size="lg" align="center">
            Enter the 6-digit code shown on your phone.
          </Text>
        </div>
        <OtpInput label="6-digit code" value={code} onChange={setCode} onComplete={submit} invalid={!!error} disabled={busy} describedBy={error ? 'code-error' : undefined} />
        {error && (
          <Text id="code-error" role="alert" tone="danger" align="center">
            {MESSAGES[error] ?? 'Something went wrong. Try again.'}
          </Text>
        )}
        <div className="flex flex-col gap-2.5">
          <Button type="submit" disabled={code.length < 6} loading={busy} loadingLabel="Checking code…">
            Continue
          </Button>
          <Button variant="secondary" onClick={() => send({ type: 'CLOSE_CODE_ENTRY' })} disabled={busy}>
            Cancel
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
