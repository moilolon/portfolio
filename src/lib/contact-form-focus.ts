import type { FocusRequest } from '@/lib/contact-form-state';
import { moveFocus } from '@/lib/focus';

// What the box of a failure says below `sm` only, where no notice says it
export const SMALL_SCREEN_ID = 'small-screen-failure';

const SEND = '[type="submit"]';
// The `max-sm` of Tailwind, below which only the content of the window scrolls
const SMALL_SCREEN = '(width < 40rem)';

// Takes the focus to where a failure of the contact form is read, unless the visitor is busy in
// another control. `sentFrom` is the element that had the focus when the message was sent.
export function focusFailure(form: HTMLElement | null, request: FocusRequest | null, sentFrom: Element | null): void {
  if (!request) {
    return;
  }
  const target = form?.querySelector<HTMLElement>(request.target === 'send' ? SEND : `[name="${request.target}"]`);
  // WebKit scrolls to what takes the focus a moment later, and would undo what is shown together
  const isSmall = matchMedia(SMALL_SCREEN).matches;
  moveFocus(target, request.leavesSender ? sentFrom : null, isSmall);

  if (form && target && isSmall) {
    showTogether(form, target);
  }
}

// The box takes the place of the button, which may be left below the edge, and the browser scrolls
// nothing when the focus was already there, nor would it show the error under the field it goes to.
// Each one is scrolled just as much as it needs, and the last one always ends in view: when they do
// not all fit, the button is the first to go, then the box. What stays is what has the focus, or
// where it was to go when it is not in the form.
function showTogether(form: HTMLElement, target: HTMLElement): void {
  const send = form.querySelector(SEND);
  // A field goes with its label and its error, the button without the note under it
  const partWith = (element: Element | null) => {
    const part = [...form.children].find((child) => child.contains(element));
    return part?.contains(send) ? element : part;
  };
  const box = form.querySelector(`#${SMALL_SCREEN_ID}`)?.closest('[role="alert"]');
  const kept = partWith(document.activeElement) ?? partWith(target);
  for (const shown of kept === send ? [send, box] : [box && send, box, kept]) {
    shown?.scrollIntoView({ block: 'nearest' });
  }
}
