'use client';
import { Upload } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { fileToJpegDataUrl } from '@/lib/image';
import { Button, Icon, Text } from '../ui';

interface Props {
  label: string;
  onImage: (dataUrl: string) => void;
  variant?: 'secondary' | 'ghost' | 'link';
  withIcon?: boolean;
}

/** A button that opens the file picker, then compresses the chosen image before handing it over. */
export function FilePickerButton({ label, onImage, variant = 'secondary', withIcon = true }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const errId = useId();
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          try {
            setError(null);
            onImage(await fileToJpegDataUrl(file));
          } catch {
            setError('We couldn’t read that file. Choose a photo (JPG or PNG).');
          }
        }}
      />
      <Button variant={variant} onClick={() => input.current?.click()} icon={withIcon ? <Icon icon={Upload} /> : undefined} aria-describedby={error ? errId : undefined}>
        {label}
      </Button>
      {error && (
        <Text id={errId} role="alert" tone="danger" size="md" align="center">
          {error}
        </Text>
      )}
    </>
  );
}
