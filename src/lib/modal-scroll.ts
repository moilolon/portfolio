// How the content of a window scrolls below `sm`, where only it does, under the title and the close
// button. With the keys the browser scrolls just what is around the focus, and the focus may be on
// the window itself or on that button.

type ScrollKey = Pick<KeyboardEvent, 'key' | 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey' | 'preventDefault'>;

const LINE = 40;
// A little of what was on screen stays there, to go on reading
const pageOf = (content: HTMLElement) => content.clientHeight * 0.875;

const MOVES: Record<string, (content: HTMLElement) => number> = {
  'ArrowDown': () => LINE,
  'ArrowUp': () => -LINE,
  'PageDown': pageOf,
  'PageUp': (content) => -pageOf(content),
  'End': (content) => content.scrollHeight,
  'Home': (content) => -content.scrollHeight,
  ' ': pageOf,
  'Shift+ ': (content) => -pageOf(content),
  'Control+End': (content) => content.scrollHeight,
  'Control+Home': (content) => -content.scrollHeight,
  // Cmd, on a Mac
  'Meta+ArrowDown': (content) => content.scrollHeight,
  'Meta+ArrowUp': (content) => -content.scrollHeight,
};

// The key with the modifiers it is pressed with, as `MOVES` names it
const nameOf = ({ key, ctrlKey, altKey, metaKey, shiftKey }: ScrollKey) =>
  [ctrlKey && 'Control', altKey && 'Alt', metaKey && 'Meta', shiftKey && 'Shift', key].filter(Boolean).join('+');

const isScrollable = (content: HTMLElement) => content.scrollHeight > content.clientHeight;

// Whether the focus is in a control that is not of the window, which keeps its keys: an extension of
// the browser may draw one over the page
const isElsewhere = (focused: Element | null, content: HTMLElement) =>
  focused !== null && focused !== document.body && !content.closest('[role="dialog"]')?.contains(focused);

// Scrolls the content with a key pressed in the rest of its window, or nowhere. Inside, the browser
// does it.
export function scrollWithKey(event: ScrollKey, content: HTMLElement): void {
  const move = MOVES[nameOf(event)];
  const focused = document.activeElement as HTMLElement | null;
  // Space presses the control that has the focus
  const isPress = event.key === ' ' && focused !== null && focused.tabIndex >= 0;
  if (!move || isPress || isElsewhere(focused, content)) {
    return;
  }
  if (content.contains(focused) || content.closest('[inert]') || !isScrollable(content)) {
    return;
  }
  event.preventDefault();
  content.scrollBy({ top: move(content) });
}

// Scrolls the content with the keys while it is on the page, and tells whether there is anything to
// scroll each time that it, or what it holds, changes its size. Returns how to stop.
export function watchScroll(content: HTMLElement, tell: (scrolls: boolean) => void): () => void {
  const observer = new ResizeObserver(() => tell(isScrollable(content)));
  for (const element of [content, ...content.children]) {
    observer.observe(element);
  }
  const handleKeyDown = (event: KeyboardEvent) => scrollWithKey(event, content);
  document.addEventListener('keydown', handleKeyDown);

  return () => {
    observer.disconnect();
    document.removeEventListener('keydown', handleKeyDown);
  };
}
