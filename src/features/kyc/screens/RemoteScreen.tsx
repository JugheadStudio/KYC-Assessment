'use client';
import { Button, Surface } from '@/components/ui';
import { StatusRow, TitleBlock, type RowState } from '@/components/common';
import { CenteredScreen } from '@/components/layout';
import type { ScreenProps } from './types';

/** Shown on a device while the other device is driving the journey. */
export function RemoteScreen({ context, send, chrome, takingBack }: ScreenProps & { takingBack: boolean }) {
  const other = context.device === 'desktop' ? 'phone' : 'computer';
  const summary = context.summary;
  const atReview = !!summary?.faceMatched;
  const rows: { title: string; state: RowState; detail?: string }[] = [
    { title: other === 'phone' ? 'Phone connected' : 'Computer connected', state: 'done' },
    { title: 'Taking your photos', state: atReview ? 'done' : 'now' },
    { title: 'Review and submit', state: atReview ? 'now' : 'todo' },
  ];
  return (
    <CenteredScreen width="sm" onHelp={chrome.onHelp}>
      <TitleBlock title={`Continue on your ${other}`} subtitle="This page updates when you’re done" desktopAlign="center" />
      <Surface className="w-full">
        <ol className="flex flex-col gap-5" aria-live="polite">
          {rows.map((row) => (
            <StatusRow key={row.title} {...row} />
          ))}
        </ol>
      </Surface>
      <Button variant="secondary" onClick={() => send({ type: 'TAKE_BACK' })} loading={takingBack} loadingLabel="Switching…">
        Continue here instead
      </Button>
    </CenteredScreen>
  );
}
