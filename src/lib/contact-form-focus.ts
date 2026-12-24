import type { FocusRequest } from '@/lib/contact-form-state';
import { moveFocus } from '@/lib/focus';

// Takes the focus to where a failure of the contact form is read, unless the visitor is busy in
// another control. `sentFrom` is the element that had the focus when the message was sent.
export function focusFailure(form: HTMLElement | null, request: FocusRequest | null, sentFrom: Element | null): void {
  if (!request) {
    return;
  }
  const selector = request.target === 'send' ? '[type="submit"]' : `[name="${request.target}"]`;
  moveFocus(form?.querySelector<HTMLElement>(selector), request.leavesSender ? sentFrom : null);
}
