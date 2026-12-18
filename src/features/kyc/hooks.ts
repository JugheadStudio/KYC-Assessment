'use client';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import type { SnapshotFrom } from 'xstate';
import type { KycMachine } from './machine/kycMachine';
import type { KycEvent } from './machine/types';

type MachineState = SnapshotFrom<KycMachine>;

/**
 * React Query owns "what does the server say about this session?".
 * Every answer is forwarded to the machine as SESSION_UPDATE, which decides what it means
 * (phone connected, other device took over, result ready).
 */
export function useSessionSync(machineState: MachineState, send: (e: KycEvent) => void) {
  const credentials = machineState.context.credentials;
  const expired = machineState.matches({ session: 'expired' });
  const idle = machineState.matches({ journey: 'idle' }) || machineState.matches({ journey: 'complete' }) || machineState.matches({ journey: 'error' });
  const processing = machineState.matches({ journey: 'processing' }) || machineState.matches({ journey: 'remote' });

  const query = useQuery({
    queryKey: ['session', credentials?.sessionId],
    queryFn: () => api.getSession(credentials!),
    enabled: !!credentials && !expired && !idle,
    refetchInterval: processing ? 1500 : 2500,
    // Polling must not keep the session alive forever in a background tab.
    refetchIntervalInBackground: false,
    retry: (count, error) => !(error instanceof ApiError && (error.status === 401 || error.status === 410)) && count < 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    gcTime: 0,
  });

  useEffect(() => {
    if (query.data) send({ type: 'SESSION_UPDATE', summary: query.data });
    // dataUpdatedAt changes on every successful poll, even when the body is identical.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.dataUpdatedAt]);

  useEffect(() => {
    // The server deleted the session (timeout on another tab or device). Treat it like our own timeout.
    if (query.error instanceof ApiError && query.error.status === 410) send({ type: 'DELETE_AND_EXIT' });
  }, [query.error, send]);
}

/** Browser signals the machine cares about: connectivity and "the user is still here". */
export function useWindowSignals(send: (e: KycEvent) => void) {
  useEffect(() => {
    if (!navigator.onLine) send({ type: 'OFFLINE' });
    const off = () => send({ type: 'OFFLINE' });
    const on = () => send({ type: 'RECONNECT' });
    window.addEventListener('offline', off);
    window.addEventListener('online', on);

    let last = 0;
    const activity = () => {
      const now = Date.now();
      if (now - last < 4000) return;
      last = now;
      send({ type: 'ACTIVITY' });
    };
    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll'] as const;
    events.forEach((eventName) => window.addEventListener(eventName, activity, { passive: true }));
    return () => {
      window.removeEventListener('offline', off);
      window.removeEventListener('online', on);
      events.forEach((eventName) => window.removeEventListener(eventName, activity));
    };
  }, [send]);
}

/** Seconds until the machine's "warning" state expires. Derived from when we entered it. */
export function useWarningCountdown(open: boolean, graceMs: number) {
  const [deadline, setDeadline] = useState<number | null>(null);
  useEffect(() => {
    const id = setTimeout(() => setDeadline(open ? Date.now() + graceMs : null), 0);
    return () => clearTimeout(id);
  }, [open, graceMs]);
  return open ? deadline : null;
}
