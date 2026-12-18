'use client';
import { useRef } from 'react';
import { cn } from '@/lib/cn';

interface Props {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  label: string;
  describedBy?: string;
}

/** Six boxes that behave like one field: typing, backspace, arrows and paste all work. */
export function OtpInput({ length = 6, value, onChange, onComplete, invalid, disabled, label, describedBy }: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, position) => value[position] ?? '');

  const set = (next: string) => {
    const clean = next.replace(/\D/g, '').slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
    return clean;
  };

  return (
    <div role="group" aria-label={label} className="flex justify-center gap-2.5">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={digit}
          disabled={disabled}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const typed = event.target.value.replace(/\D/g, '');
            if (!typed) return set(value.slice(0, index) + value.slice(index + 1));
            const next = set(value.slice(0, index) + typed + value.slice(index + 1));
            refs.current[Math.min(index + 1, length - 1)]?.focus();
            return next;
          }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace' && !digit && index > 0) refs.current[index - 1]?.focus();
            if (event.key === 'ArrowLeft' && index > 0) refs.current[index - 1]?.focus();
            if (event.key === 'ArrowRight' && index < length - 1) refs.current[index + 1]?.focus();
          }}
          onPaste={(event) => {
            event.preventDefault();
            const next = set(event.clipboardData.getData('text'));
            refs.current[Math.min(next.length, length - 1)]?.focus();
          }}
          className={cn(
            'h-17 w-14 rounded-2xl border bg-bg text-center text-[28px] font-bold text-fg',
            invalid ? 'border-danger' : digit ? 'border-line-strong' : 'border-line',
            'focus:border-accent',
          )}
        />
      ))}
    </div>
  );
}
