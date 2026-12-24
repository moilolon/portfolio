'use client';

import { useEffect, useEffectEvent, useId, useRef, useState, type RefObject } from 'react';
import { CloseIcon } from '@/components/icons/navigation';
import Portal from '@/components/ui/Portal';
import { closeOnPressOutside, isDrawn, returnFocus } from '@/lib/focus';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  // The buttons that open it, one for each width of the page: the one on screen gets the focus back
  openers: RefObject<HTMLElement | null>[];
  title: string;
  // Text of the close button, for screen readers
  closeLabel: string;
  children: React.ReactNode;
}

// What Tab can land on inside the dialog
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Modal({ isOpen, onClose, openers, title, closeLabel, children }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Stays true after closing until the exit transition ends, so the modal can fade out
  const [isAnimating, setIsAnimating] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  // Counts the times it has opened. Each one draws new children, even while the last one fades out.
  const [opening, setOpening] = useState(0);

  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setIsAnimating(true);
      setOpening(opening + 1);
    }
  }

  // The latest onClose without making the effect below run again when the parent re-renders
  const close = useEffectEvent(onClose);
  const leave = useEffectEvent(() => returnFocus(openers.map((opener) => opener.current)));

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const dialog = dialogRef.current;
    dialog?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        return;
      }
      if (e.key !== 'Tab' || !dialog) {
        return;
      }

      // Keep Tab inside the dialog: from the last control it goes to the first, and back
      const controls = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(isDrawn);
      const first = controls[0];
      const last = controls[controls.length - 1];
      const active = document.activeElement;

      if (!first || !last) {
        e.preventDefault();
      } else if (e.shiftKey && (active === first || active === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      } else if (!dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    const handleClickOutside = (e: MouseEvent) => closeOnPressOutside(e, overlayRef.current, close);

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = '';
      leave();
    };
  }, [isOpen]);

  if (!isOpen && !isAnimating) return null;

  const handleAnimationEnd = () => {
    if (!isOpen) {
      setIsAnimating(false);
    }
  };

  return (
    <Portal>
      <div
        ref={overlayRef}
        className={`fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onTransitionEnd={handleAnimationEnd}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          // While it fades out, nothing in it can take the focus
          inert={!isOpen}
          className={`bg-card dark:border dark:border-border rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto max-sm:scroll-pt-18 max-sm:scroll-pb-2 transition-all duration-300 focus:outline-none ${
            isOpen ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
          }`}
        >
          {/* Below `sm` it stays at the top while the rest scrolls, so that the window can always be closed */}
          <div className="flex items-center justify-between px-6 pt-6 max-sm:sticky max-sm:top-0 max-sm:z-10 max-sm:bg-card max-sm:pb-3">
            <h2 id={titleId} className="text-2xl font-bold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-foreground/60 hover:text-foreground hover:bg-foreground/10 transition-colors disabled:cursor-not-allowed cursor-pointer"
            >
              <CloseIcon />
              <span className="sr-only">{closeLabel}</span>
            </button>
          </div>
          <div key={opening} className="p-6 max-sm:pt-3">
            {children}
          </div>
        </div>
      </div>
    </Portal>
  );
}
