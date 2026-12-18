'use client';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { api, type Credentials } from '@/lib/api';
import { KycApp } from '@/features/kyc/KycApp';
import { ErrorScreen } from '@/features/kyc/screens/ResultScreens';
import { Spinner } from '@/components/ui';

/**
 * The page a QR code opens on the phone. The one-time secret is in the URL fragment,
 * which browsers never send to the server, so it stays out of logs and referrers.
 */
export default function PhoneEntry({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [credentials, setCreds] = useState<Credentials | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const secret = window.location.hash.slice(1);
    // Remove the secret from the address bar and history as soon as we have it.
    history.replaceState(null, '', window.location.pathname);
    const connect = async () => {
      if (!secret) throw new Error('This link is missing its code. Scan the QR code again.');
      const connection = await api.connectPhone(id, secret);
      setCreds({ sessionId: connection.sessionId, token: connection.token });
    };
    connect().catch((e: Error) => setError(e.message || 'This link has expired. Scan a new code.'));
  }, [id]);

  if (error) return <ErrorScreen message={error} onAgain={() => router.push('/')} />;
  if (!credentials)
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status">
        <Spinner className="size-7" />
        <span className="sr-only">Connecting</span>
      </div>
    );
  return <KycApp resume={credentials} />;
}
