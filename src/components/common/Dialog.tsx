'use client';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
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

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    return () => opener?.focus?.();
  }, [open]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      element.focus({ preventScroll: true });
    }
    if (!open && element.open) element.close();
  }, [open]);

  const [dragOffset, setDragOffset] = useState(0);
  const dragStart = useRef<number | null>(null);
  const draggable = placement === 'switch' && dismissible;
  const onDragStart = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggable || (event.target as HTMLElement).closest('button, a, input')) return;
    dragStart.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onDragMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return;
    setDragOffset(Math.max(0, event.clientY - dragStart.current));
  };
  const onDragEnd = () => {
    if (dragStart.current === null) return;
    dragStart.current = null;
    const shouldClose = dragOffset > 90;
    setDragOffset(0);
    if (shouldClose) onClose?.();
  };

  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-label={label}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose?.();
      }}
      onClick={(event) => {
        if (dismissible && event.target === ref.current) onClose?.();
      }}
      className={cn(
        'm-0 max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-fg outline-none backdrop:animate-fade',
        placement === 'center' && 'm-auto w-[min(440px,calc(100vw-32px))]',
        placement === 'switch' && 'fixed inset-x-0 bottom-0 top-auto w-full lg:inset-0 lg:m-auto lg:h-fit lg:w-100',
      )}
    >
      <div
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        style={dragOffset ? { transform: `translateY(${dragOffset}px)`, transition: 'none' } : undefined}
        className={cn(
          draggable && 'max-lg:touch-none',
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
