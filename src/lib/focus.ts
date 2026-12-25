// The moves of the focus that the page makes by itself, and when it may make them.

// Whether an element is drawn, and can then take the focus
export const isDrawn = (element: HTMLElement): boolean => element.offsetParent !== null;

// Moves the focus only when nobody is using it, so that it is never taken from a visitor who has
// gone on to another control or is typing in it. Nobody uses it when it is nowhere, on something
// that Tab does not reach (the page, or a window itself, where WebKit leaves it after a click on a
// button), in a window that is closing or, when given, still in the control the visitor acted from.
// The browser scrolls to it, unless the caller does.
export function moveFocus(target: HTMLElement | null | undefined, from: Element | null = null, preventScroll = false): void {
  const focused = document.activeElement as HTMLElement | null;
  if (!focused || focused === from || focused.tabIndex < 0 || focused.closest('[inert]')) {
    target?.focus({ preventScroll });
  }
}

// Gives the focus back when a window closes: to the first of the buttons that open it that is
// drawn, since each width of the page has its own
export function returnFocus(openers: (HTMLElement | null)[]): void {
  moveFocus(openers.find((opener) => opener && isDrawn(opener)));
}

// Closes a window when the press falls on what surrounds it. The browser must not follow the press:
// it would take the focus to the page after it is given back.
export function closeOnPressOutside(
  event: Pick<MouseEvent, 'target' | 'preventDefault'>,
  overlay: HTMLElement | null,
  close: () => void,
): void {
  if (event.target === overlay) {
    event.preventDefault();
    close();
  }
}
