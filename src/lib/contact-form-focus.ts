import type { FocusRequest } from '@/lib/contact-form-state';
import { isDrawn, moveFocus } from '@/lib/focus';

// What the box of a failure says below `sm` only, where no notice says it
export const SMALL_SCREEN_ID = 'small-screen-failure';

const SEND = '[type="submit"]';

// Takes the focus to where a failure of the contact form is read, unless the visitor is busy in
// another control. `sentFrom` is the element that had the focus when the message was sent.
export function focusFailure(form: HTMLElement | null, request: FocusRequest | null, sentFrom: Element | null): void {
  if (!request) {
    return;
  }
  const target = form?.querySelector<HTMLElement>(request.target === 'send' ? SEND : `[name="${request.target}"]`);
  moveFocus(target, request.leavesSender ? sentFrom : null);

  const said = form?.querySelector<HTMLElement>(`#${SMALL_SCREEN_ID}`);
  if (form && target && said && isDrawn(said)) {
    showTogether(form, target, said);
  }
}

// The box takes the place of the button, which may be left below the edge, and the browser scrolls
// nothing when the focus was already there. Each one is scrolled just as much as it needs, and the
// last one always ends in view: when they do not all fit, the button is the first to go, then the
// box. The part that stays is the one with the focus, its error included, or the one where the focus
// was to go when it is not in the form.
function showTogether(form: HTMLElement, target: HTMLElement, said: HTMLElement): void {
  const partWith = (element: Element | null) => [...form.children].find((part) => part.contains(element));
  const part = partWith(document.activeElement) ?? partWith(target);
  for (const shown of [form.querySelector(SEND), said.closest('[role="alert"]'), part]) {
    shown?.scrollIntoView({ block: 'nearest' });
  }
}
