'use client';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Spinner } from '@/components/ui';

/** QR code for the handoff link. Generated in the browser, so the secret never goes to a third party. */
export function QrCode({ value, size = 240 }: { value: string | null; size?: number }) {
  const [rendered, setRendered] = useState<{ value: string; url: string } | null>(null);
  useEffect(() => {
    let live = true;
    if (!value) return;
    QRCode.toDataURL(value, { width: size * 2, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#101314', light: '#ffffff' } })
      .then((url) => live && setRendered({ value, url }))
      .catch(() => live && setRendered(null));
    return () => {
      live = false;
    };
  }, [value, size]);
  const src = rendered && rendered.value === value ? rendered.url : null;

  return (
    <div className="flex items-center justify-center rounded-3xl bg-white p-4" style={{ width: size + 32, height: size + 32 }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} width={size} height={size} alt="QR code. Scan it with your phone camera to continue on your phone." />
      ) : (
        <Spinner className="size-8 text-[#101314]" />
      )}
    </div>
  );
}
