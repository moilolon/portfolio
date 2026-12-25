import assert from 'node:assert/strict';
import { mock } from 'node:test';

// Only for the tests: as much of the page as the moves of the focus, and the scroll that goes with
// them, read. Nothing is drawn.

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

interface Content {
  holds: Element[];
  // The window it is in, and the rest of what that one holds
  window?: HTMLElement;
  around?: Element[];
  isInert?: boolean;
  clientHeight: number;
  scrollHeight: number;
}

// The content of a window: what it holds, how much of it is on screen and how much there is
export function content({ holds, window = element({ tabIndex: -1 }), around = [], isInert, clientHeight, scrollHeight }: Content) {
  const scrollBy = mock.fn((how: ScrollToOptions) => void how);
  const part = element({ tabIndex: -1, isInert });
  const isIn = (places: Element[]) => (other: Element | null) => other !== null && places.includes(other);
  Object.assign(window, { contains: isIn([window, ...around, part, ...holds]) });
  const ancestors: Record<string, Element | null> = { '[role="dialog"]': window, '[inert]': isInert ? window : null };
  const closest = (selector: string) => ancestors[selector];
  const place = { children: holds, clientHeight, scrollHeight, contains: isIn([part, ...holds]), closest };
  return Object.assign(part, place as unknown as HTMLDivElement, { scrollBy });
}

// What has the focus of the page when no control has it
export const body = element({ tabIndex: -1 });

// Puts the focus of the page on an element, or nowhere. Gives how to press a key in that page.
export function focusOn(activeElement: Element | null) {
  const listeners = new Set<(event: unknown) => void>();
  const document = {
    activeElement,
    body,
    addEventListener: (_type: 'keydown', listener: (event: unknown) => void) => listeners.add(listener),
    removeEventListener: (_type: 'keydown', listener: (event: unknown) => void) => listeners.delete(listener),
  };
  Object.assign(globalThis, { document });
  return { press: (event: Partial<KeyboardEvent>) => listeners.forEach((listener) => listener(event)) };
}

// The `max-sm` of Tailwind
const SMALL_SCREEN = '(width < 40rem)';

// Says whether the page is as narrow as a phone. It answers to no other width.
export function setSmallScreen(isSmall: boolean): void {
  const matchMedia = (query: string) => {
    assert.equal(query, SMALL_SCREEN);
    return { matches: isSmall };
  };
  Object.assign(globalThis, { matchMedia });
}

// Stands for the observer of sizes: what is being observed, and how to say that it has changed
export function observeSizes() {
  const observed: Element[] = [];
  let tell = () => {};
  class ResizeObserver {
    constructor(callback: () => void) {
      tell = callback;
    }

    observe = (target: Element) => observed.push(target);
    disconnect = () => observed.splice(0);
  }
  Object.assign(globalThis, { ResizeObserver });
  return { observed, change: () => tell() };
}
