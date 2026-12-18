import { Check, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { IdCardArt, Icon, PassportArt, PortraitArt, Text } from '@/components/ui';
import type { DocType } from '@/lib/types';

type State = 'comparing' | 'matched' | 'nomatch';

function Tile({ label, state, children }: { label: string; state: State; children: React.ReactNode }) {
  return (
    <figure className="relative m-0 flex-1">
      <div
        className={cn(
          'relative flex h-full min-h-37.5 items-center justify-center overflow-hidden rounded-3xl border-2 bg-surface',
          state === 'comparing' && 'animate-pulse-soft border-accent',
          state === 'matched' && 'border-success',
          state === 'nomatch' && 'border-danger',
        )}
      >
        {children}
        {state !== 'comparing' && (
          <span
            className={cn('absolute right-3 top-3 flex size-8 items-center justify-center rounded-full text-on-accent', state === 'matched' ? 'bg-success' : 'bg-danger')}
          >
            <Icon icon={state === 'matched' ? Check : X} size={18} strokeWidth={3.2} />
          </span>
        )}
      </div>
      <Text as="span" size="sm" className="sr-only">
        {label}
      </Text>
    </figure>
  );
}

/** Two equal tiles: your ID on top, your selfie below. */
export function FaceMatchGraphic({ state, docType, idImage, selfie }: { state: State; docType: DocType | null; idImage?: string; selfie?: string | null }) {
  return (
    <div className="flex h-full w-full max-w-85 flex-col gap-3" role="img" aria-label={state === 'comparing' ? 'Comparing your ID photo with your selfie' : state === 'matched' ? 'Your ID photo and selfie match' : 'Your ID photo and selfie do not match'}>
      <Tile label="Your ID" state={state}>
        {idImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={idImage} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="w-[62%]">{docType === 'passport' ? <PassportArt /> : <IdCardArt />}</div>
        )}
      </Tile>
      <Tile label="Your selfie" state={state}>
        {selfie ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={selfie} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="h-full w-[40%] min-w-30">
            <PortraitArt />
          </div>
        )}
      </Tile>
    </div>
  );
}
