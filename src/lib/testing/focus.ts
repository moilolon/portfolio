import { mock } from 'node:test';

// Only for the tests: as much of the page as the moves of the focus read. Nothing is drawn.

interface Place {
  tabIndex?: number;
  isInert?: boolean;
  isDrawn?: boolean;
}

// An element, which Tab reaches and which is drawn unless it says otherwise
export function element({ tabIndex = 0, isInert = false, isDrawn = true }: Place = {}) {
  const [focus, scrollIntoView] = [mock.fn(), mock.fn()];
  const place = { tabIndex, offsetParent: isDrawn ? {} : null, closest: () => (isInert ? {} : null), focus, scrollIntoView };
  return Object.assign(place as unknown as HTMLElement, { focus, scrollIntoView });
}

// Puts the focus of the page on an element, or nowhere
export function focusOn(activeElement: Element | null): void {
  Object.assign(globalThis, { document: { activeElement } });
}
