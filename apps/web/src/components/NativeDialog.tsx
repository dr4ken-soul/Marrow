'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface NativeDialogProps {
  open: boolean;
  label: string;
  className?: string;
  children: ReactNode;
}

/**
 * A real modal dialog backed by the native `<dialog>` element.
 *
 * React cannot open a dialog through the `open` attribute alone: that renders a
 * non-modal box that stays in the normal document flow and never reaches the
 * top layer. The browser requires `showModal()`, so the element is opened and
 * closed imperatively whenever the `open` prop changes.
 */
export function NativeDialog({ open, label, className, children }: NativeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) {
      if (typeof element.showModal === 'function') element.showModal();
      else element.setAttribute('open', '');
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  return (
    <dialog ref={ref} aria-label={label} className={className}>
      {children}
    </dialog>
  );
}
