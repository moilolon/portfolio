'use client';

import { useCallback, useState, type KeyboardEvent, type ReactNode } from 'react';
import { watchScroll } from '@/lib/modal-scroll';

interface ModalContentProps {
  // The id of the title of the window, which also names this part when it scrolls
  titleId: string;
  children: ReactNode;
}

// What a window holds under its title. Below `sm` only this scrolls, so that the window can always
// be closed; from there up the whole window does, and this is just a <div>.
export default function ModalContent({ titleId, children }: ModalContentProps) {
  const [scrolls, setScrolls] = useState(false);
  const watch = useCallback((content: HTMLDivElement) => watchScroll(content, setScrolls), []);
  // Tab does not stop here, as it would in Firefox: the keys scroll it from anywhere in the window
  const region = scrolls ? { 'role': 'region', 'aria-labelledby': titleId, 'tabIndex': -1 } : {};

  // A click on the text leaves the focus here, and from here Firefox takes Shift+Tab out of the page.
  // From the window itself, `Modal` sends that same key to the last control.
  const handleKeyDown = ({ key, shiftKey, target, currentTarget }: KeyboardEvent<HTMLDivElement>) => {
    if (key === 'Tab' && shiftKey && target === currentTarget) {
      currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus();
    }
  };

  return (
    // The margin of the scroll leaves room for the outline of the control that takes the focus
    <div
      ref={watch}
      {...region}
      onKeyDown={handleKeyDown}
      className="p-6 max-sm:pt-3 max-sm:overflow-y-auto max-sm:outline-none max-sm:scroll-py-2"
    >
      {children}
    </div>
  );
}
