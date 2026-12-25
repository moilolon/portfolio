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
  isInert?: boolean;
  clientHeight: number;
  scrollHeight: number;
}

// The content of a window: what it holds, how much of it is on screen and how much there is
export function content({ holds, isInert, clientHeight, scrollHeight }: Content) {
  const scrollBy = mock.fn((how: ScrollToOptions) => void how);
  const place = { children: holds, clientHeight, scrollHeight, contains: (other: Element | null) => other !== null && holds.includes(other) };
  return Object.assign(element({ tabIndex: -1, isInert }), place as unknown as HTMLDivElement, { scrollBy });
}

// Puts the focus of the page on an element, or nowhere. Gives how to press a key in that page.
export function focusOn(activeElement: Element | null) {
  const listeners = new Set<(event: unknown) => void>();
  const document = {
    activeElement,
    addEventListener: (_type: 'keydown', listener: (event: unknown) => void) => listeners.add(listener),
    removeEventListener: (_type: 'keydown', listener: (event: unknown) => void) => listeners.delete(listener),
  };
  Object.assign(globalThis, { document });
  return { press: (event: Partial<KeyboardEvent>) => listeners.forEach((listener) => listener(event)) };
}

// Says whether the page is as narrow as a phone
export function setSmallScreen(isSmall: boolean): void {
  Object.assign(globalThis, { matchMedia: () => ({ matches: isSmall }) });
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
