'use client';
import { Check, CircleAlert, ShieldX, TimerOff, WifiOff } from 'lucide-react';
import { Button, Surface, Text } from '@/components/ui';
import { HeroIcon, StatusRow, TitleBlock, type RowState } from '@/components/common';
import { CenteredScreen } from '@/components/layout';
import { copy } from '../copy';
import type { SessionSummary } from '@/lib/types';

const STAGES = ['received', 'checking', 'preparing'] as const;

/** Submitted. We show real stages from the status endpoint, not a fake progress bar. */
export function ProcessingScreen({ summary, submitFailed, onRetry, onCheckLater }: { summary: SessionSummary | null; submitFailed: boolean; onRetry: () => void; onCheckLater: () => void }) {
  const stage = summary?.processing?.stage ?? 'received';
  const slow = summary?.processing?.slow ?? false;
  const at = STAGES.indexOf(stage);
  const state = (i: number): RowState => (i < at ? 'done' : i === at ? 'now' : 'todo');
  if (submitFailed) {
    return (
      <CenteredScreen header={false} width="sm">
        <HeroIcon icon={CircleAlert} tone="danger" />
        <TitleBlock desktopAlign="center" title="We couldn’t submit" tone="danger" subtitle="Check your connection and try again" />
        <Button onClick={onRetry}>Try again</Button>
      </CenteredScreen>
    );
  }
  return (
    <CenteredScreen header={false} width="sm">
      <TitleBlock desktopAlign="center" title={slow ? 'Taking longer than usual' : 'Checking your details'} subtitle={slow ? 'You don’t need to wait. Your result will be ready soon.' : 'This usually takes under a minute'} />
      <Surface className="w-full">
        <ol className="flex flex-col gap-5" aria-live="polite">
          <StatusRow state={state(0)} title="Submission received" />
          <StatusRow state={state(1)} title="Running final checks" />
          <StatusRow state={state(2)} title="Preparing your result" />
        </ol>
      </Surface>
      <Button variant="secondary" onClick={onCheckLater}>
        Close and check later
      </Button>
    </CenteredScreen>
  );
}

export function ResultScreen({ summary, onAgain }: { summary: SessionSummary | null; onAgain: () => void }) {
  const verified = summary?.status === 'verified';
  return (
    <CenteredScreen header={false} width="sm">
      <HeroIcon icon={verified ? Check : ShieldX} tone={verified ? 'success' : 'danger'} />
      <TitleBlock desktopAlign="center"
        title={verified ? 'You’re verified' : 'We couldn’t verify you'}
        tone={verified ? 'success' : 'danger'}
        subtitle={verified ? 'Thanks. You can close this page now.' : 'Our final checks couldn’t confirm that your document is genuine.'}
      />
      {summary?.reference && (
        <Surface className="w-full">
          <dl className="flex justify-between gap-4 text-[15px]">
            <dt className="text-muted">Reference</dt>
            <dd className="m-0 font-semibold">{summary.reference}</dd>
          </dl>
        </Surface>
      )}
      <div className="flex w-full flex-col gap-2.5">
        {verified ? (
          <Text size="sm" align="center">Keep your reference number in case you need to contact us.</Text>
        ) : (
          <>
            <Button onClick={onAgain}>Try again</Button>
            <Button variant="secondary" onClick={() => (window.location.href = `mailto:${copy.support}`)}>
              Contact support
            </Button>
          </>
        )}
      </div>
    </CenteredScreen>
  );
}

export function ErrorScreen({ message, onAgain }: { message: string | null; onAgain: () => void }) {
  return (
    <CenteredScreen header={false} width="sm">
      <HeroIcon icon={CircleAlert} tone="danger" />
      <TitleBlock desktopAlign="center" title="Something went wrong" tone="danger" subtitle={message ?? 'Please start again.'} />
      <Button onClick={onAgain}>Start again</Button>
    </CenteredScreen>
  );
}

export function OfflineScreen({ reconnecting, onReconnect }: { reconnecting: boolean; onReconnect: () => void }) {
  return (
    <CenteredScreen header={false} width="sm">
      <HeroIcon icon={WifiOff} tone="danger" />
      <TitleBlock desktopAlign="center" title={copy.offline.title} tone="danger" subtitle={copy.offline.subtitle} />
      <Button onClick={onReconnect} loading={reconnecting} loadingLabel="Reconnecting…">
        Reconnect
      </Button>
    </CenteredScreen>
  );
}

export function SessionExpiredScreen({ onAgain }: { onAgain: () => void }) {
  return (
    <CenteredScreen header={false} width="sm">
      <HeroIcon icon={TimerOff} tone="danger" />
      <TitleBlock desktopAlign="center" title="Session timed out" tone="danger" subtitle="Your progress was lost. Please try again." />
      <Button onClick={onAgain}>Start again</Button>
    </CenteredScreen>
  );
}

