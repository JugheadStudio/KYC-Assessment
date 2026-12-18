'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toJpegDataUrl } from './image';

export type CameraState = 'starting' | 'ready' | 'denied' | 'unavailable';

/** Ask the browser for camera access once. Resolves 'granted' or 'denied' and releases the camera again. */
export async function requestCameraAccess(facing: 'user' | 'environment'): Promise<'granted' | 'denied'> {
  if (!navigator.mediaDevices?.getUserMedia) return 'denied';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false });
    stream.getTracks().forEach((track) => track.stop());
    return 'granted';
  } catch {
    return 'denied';
  }
}

/** Live camera feed for a <video> element, plus a function that grabs the current frame as a JPEG. */
export function useCamera(facing: 'user' | 'environment', onDenied: () => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<CameraState>('starting');
  const deniedRef = useRef(onDenied);
  useEffect(() => {
    deniedRef.current = onDenied;
  });

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setState('unavailable');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelled) return stream.getTracks().forEach((track) => track.stop());
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }
        setState('ready');
      } catch (e) {
        if (cancelled) return;
        const name = (e as DOMException).name;
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          setState('denied');
          deniedRef.current();
        } else {
          // No camera, or it is busy. Offer the upload fallback.
          setState('unavailable');
        }
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [facing]);

  const capture = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return null;
    return toJpegDataUrl(video, video.videoWidth, video.videoHeight, facing === 'user');
  }, [facing]);

  return { videoRef, state, capture };
}
