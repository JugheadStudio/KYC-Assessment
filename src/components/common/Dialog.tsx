'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface Props {
  open: boolean;
  onClose?: () => void;
  /** Accessible name. */
  label: string;
  /** center: modal in the middle. switch: bottom sheet on phones, centered modal on desktop. */
  placement?: 'center' | 'switch';
  /** Escape / backdrop closing can be turned off for must-answer dialogs. */
  dismissible?: boolean;
  children: ReactNode;
}

/** Native <dialog>: focus trap, Escape and inert background come from the browser. */
export function Dialog({ open, onClose, label, placement = 'center', dismissible = true, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // Give focus back to whatever opened the dialog once it closes.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    return () => opener?.focus?.();
  }, [open]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose?.();
      }}
      onClick={(event) => {
        if (dismissible && event.target === ref.current) onClose?.();
      }}
      className={cn(
        'm-0 max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-fg backdrop:animate-fade',
        placement === 'center' && 'm-auto w-[min(440px,calc(100vw-32px))]',
        placement === 'switch' && 'fixed inset-x-0 bottom-0 top-auto w-full lg:inset-0 lg:m-auto lg:h-fit lg:w-100',
      )}
    >
      <div
        className={cn(
          'border border-line bg-surface p-6 shadow-[0_24px_60px_rgb(0_0_0/0.5)]',
          placement === 'center' && 'animate-in rounded-[28px]',
          placement === 'switch' && 'animate-sheet rounded-t-[28px] pb-8 lg:animate-in lg:rounded-3xl lg:pb-6',
        )}
      >
        {placement === 'switch' && <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong lg:hidden" />}
        {children}
      </div>
    </dialog>
  );
}
