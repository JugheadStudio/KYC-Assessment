'use client';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { use, useSyncExternalStore } from 'react';
import { api, ApiError } from '@/lib/api';
import { ErrorScreen, ProcessingScreen, ResultScreen } from '@/features/kyc/screens/ResultScreens';

/** Verification status tracking for people who closed the tab after submitting. */
export default function StatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  // The token lives in the URL fragment (never sent to the server); null until hydrated.
  const token = useSyncExternalStore(
    () => () => {},
    () => window.location.hash.slice(1),
    () => null,
  );

  const query = useQuery({
    queryKey: ['status', id],
    queryFn: () => api.getSession({ sessionId: id, token: token! }),
    enabled: !!token,
    refetchInterval: (query) => (query.state.data && query.state.data.status !== 'processing' ? false : 2000),
    retry: (n, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && n < 3,
  });

  if (token === '' || (query.error instanceof ApiError && query.error.status >= 400 && query.error.status < 500))
    return <ErrorScreen message="We can’t find this check. It may have expired." onAgain={() => router.push('/')} />;
  const data = query.data ?? null;
  if (data && data.status !== 'processing' && data.status !== 'in_progress') return <ResultScreen summary={data} onAgain={() => router.push('/')} />;
  return <ProcessingScreen summary={data} submitFailed={false} onRetry={() => query.refetch()} onCheckLater={() => window.close()} />;
}
