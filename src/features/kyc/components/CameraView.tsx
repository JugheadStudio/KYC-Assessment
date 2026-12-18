'use client';
import { forwardRef, useImperativeHandle } from 'react';
import { cn } from '@/lib/cn';
import { useCamera, type CameraState } from '@/lib/useCamera';
import { IdCardArt, PassportArt, PortraitArt, Text } from '@/components/ui';
import type { DocType } from '@/lib/types';

export interface CameraHandle {
  capture: () => string | null;
}

interface Props {
  kind: 'document' | 'selfie';
  docType?: DocType | null;
  side?: 'front' | 'back';
  label: string;
  /** Frame colour: blue while framing, red after a failed check. */
  tone?: 'accent' | 'danger';
  /** Shows a captured photo instead of the live feed (for the checking and failed states). */
  frozen?: string | null;
  blurredPreview?: boolean;
  /** The blue oval edge on selfies. Turned off when another component draws its own edge on top. */
  showOutline?: boolean;
  onDenied: () => void;
  onStateChange?: (state: CameraState) => void;
  className?: string;
}

const CORNERS = ['top-4 left-4 border-t-4 border-l-4 rounded-tl-2xl', 'top-4 right-4 border-t-4 border-r-4 rounded-tr-2xl', 'bottom-4 left-4 border-b-4 border-l-4 rounded-bl-2xl', 'bottom-4 right-4 border-b-4 border-r-4 rounded-br-2xl'];

/**
 * The camera viewport. Without a live stream (preview environments, no camera) it
 * shows artwork instead, so the layout never changes.
 */
export const CameraView = forwardRef<CameraHandle, Props>(function CameraView(
  { kind, docType, side = 'front', label, tone = 'accent', frozen, blurredPreview, showOutline = true, onDenied, className },
  ref,
) {
  const { videoRef, state, capture } = useCamera(kind === 'selfie' ? 'user' : 'environment', onDenied);
  useImperativeHandle(ref, () => ({ capture }), [capture]);
  const live = state === 'ready' && !frozen;
  const stroke = tone === 'danger' ? 'border-danger' : 'border-accent';

  return (
    <div
      role="img"
      aria-label={label}
      className={cn('relative flex h-67.5 items-center justify-center overflow-hidden rounded-[32px] bg-[radial-gradient(circle,#252a2d,#101314)] lg:h-110', className)}
    >
      <video
        ref={videoRef}
        playsInline
        muted
        aria-hidden="true"
        className={cn('absolute inset-0 size-full object-cover', kind === 'selfie' && '-scale-x-100', !live && 'hidden')}
      />
      {frozen && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={frozen} alt="" className={cn('absolute inset-0 size-full object-cover', blurredPreview && 'blur-[3px]')} />
      )}
      {!live && !frozen && kind === 'document' && (
        <div className="w-68 max-w-[70%] lg:w-105">
          {docType === 'passport' ? <PassportArt /> : <IdCardArt side={side} />}
        </div>
      )}

      {kind === 'document' &&
        CORNERS.map((corner) => <span key={corner} aria-hidden="true" className={cn('absolute size-8 lg:size-10', corner, stroke)} />)}

      {kind === 'selfie' && (
        <svg aria-hidden="true" viewBox="0 0 240 310" className="absolute h-[88%] w-auto overflow-visible" preserveAspectRatio="xMidYMid meet">
          <defs>
            <mask id="oval-cut">
              <rect x="-400" y="-400" width="1040" height="1110" fill="white" />
              <ellipse cx="120" cy="155" rx="104" ry="139" fill="black" />
            </mask>
          </defs>
          {!live && !frozen && (
            <foreignObject x="16" y="16" width="208" height="278" clipPath="inset(0 round 999px)">
              <div className="size-full overflow-hidden rounded-[50%] bg-surface">
                <PortraitArt />
              </div>
            </foreignObject>
          )}
          <rect x="-400" y="-400" width="1040" height="1110" fill="#0b0d0e" fillOpacity={live || frozen ? 0.55 : 0} mask="url(#oval-cut)" />
          {showOutline && <ellipse cx="120" cy="155" rx="112" ry="147" fill="none" stroke={tone === 'danger' ? '#ff8f87' : '#6cc4ff'} strokeWidth="4" />}
        </svg>
      )}

      {state === 'unavailable' && !frozen && (
        <Text size="sm" tone="muted" align="center" className="absolute inset-x-6 bottom-4 rounded-full bg-bg/80 px-3 py-1.5">
          {kind === 'selfie' ? 'No camera found. Continue on another device.' : 'No camera found. You can upload a photo instead.'}
        </Text>
      )}
    </div>
  );
});
