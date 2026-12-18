'use client';
import { ReviewCard } from '@/features/kyc/components';
import { IdCardArt, PassportArt, PortraitArt, Button, Text } from '@/components/ui';
import { TitleBlock } from '@/components/common';
import { StepScreen } from '@/components/layout';
import { DOC_LABEL, sidesFor } from '@/lib/types';
import type { ScreenProps } from './types';

function Thumb({ src, label, fallback }: { src?: string; label: string; fallback: React.ReactNode }) {
  return (
    <figure className="m-0 flex flex-1 flex-col gap-2">
      <div className="aspect-[100/63] overflow-hidden rounded-lg bg-bg">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`${label} of your document`} className="size-full object-cover" />
        ) : (
          fallback
        )}
      </div>
      <Text as="span" size="sm">
        {label}
      </Text>
    </figure>
  );
}

export function ReviewScreen({ context, send, chrome, submitting }: ScreenProps & { submitting?: boolean }) {
  const sides = context.docType ? sidesFor(context.docType) : (['front'] as const);
  return (
    <StepScreen
      step={2}
      onSwitch={chrome.onSwitch}
      onHelp={chrome.onHelp}
      title={<TitleBlock title="Review and submit" subtitle="Check these are yours before you send" desktopAlign="center" />}
      actions={
        <>
          <Text size="sm" align="center" className="order-first">
            By submitting, you confirm these are your own documents.
          </Text>
          <Button onClick={() => send({ type: 'SUBMIT' })} loading={submitting} loadingLabel="Submitting…">
            Submit for verification
          </Button>
        </>
      }
    >
      <div className="flex w-full flex-col gap-3.5">
        <ReviewCard title={context.docType ? DOC_LABEL[context.docType] : 'Your ID'} chip="Readable" editLabel="Edit ID photos" onEdit={() => send({ type: 'EDIT_ID' })}>
          <div className="flex gap-4">
            {sides.map((side) => (
              <Thumb
                key={side}
                src={context.docs[side]}
                label={side === 'front' ? (context.docType === 'passport' ? 'Photo page' : 'Front') : 'Back'}
                fallback={context.docType === 'passport' ? <PassportArt /> : <IdCardArt side={side} />}
              />
            ))}
          </div>
        </ReviewCard>
        <ReviewCard layout="inline" title="Selfie" chip="Matches your ID" editLabel="Edit selfie" onEdit={() => send({ type: 'EDIT_SELFIE' })}>
          <div className="size-14 shrink-0 overflow-hidden rounded-full bg-bg">
            {context.selfie ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={context.selfie} alt="Your selfie" className="size-full object-cover" />
            ) : (
              <PortraitArt />
            )}
          </div>
        </ReviewCard>
      </div>
    </StepScreen>
  );
}
