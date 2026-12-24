import './testing/modules.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ContactOutcome } from './contact-outcome.ts';
import { element, focusOn } from './testing/focus.ts';

const { focusFailure } = await import('./contact-form-focus.ts');
const { changeField, INITIAL_STATE, pressKey, receiveOutcome, refuse, startSending } = await import('./contact-form-state.ts');

const wrongEmail: ContactOutcome = { sent: false, message: 'checkFields', errors: { email: 'invalidEmail' }, offerEmail: false };
const failed: ContactOutcome = { sent: false, message: 'genericError', errors: {}, offerEmail: true };

// A form, and where its focus ends after a failure
function drawForm() {
  const [email, message, send, close] = [element(), element(), element(), element()];
  const controls: Record<string, HTMLElement> = { '[name="email"]': email, '[name="message"]': message, '[type="submit"]': send };
  const form = { querySelector: (selector: string) => controls[selector] } as unknown as HTMLElement;
  return { form, email, message, send, close };
}

describe('focusFailure', () => {
  it('goes to the field, or to the button, when the focus was lost while sending', () => {
    const { form, email, send } = drawForm();
    focusOn(null);

    focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), wrongEmail).focusOn, send);
    assert.deepEqual([email.focus.mock.callCount(), send.focus.mock.callCount()], [1, 0]);

    focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), failed).focusOn, send);
    assert.deepEqual([email.focus.mock.callCount(), send.focus.mock.callCount()], [1, 1]);
  });

  it('goes to the field from the control the message was sent from', () => {
    const { form, email, message, send } = drawForm();

    focusOn(send);
    focusFailure(form, refuse(INITIAL_STATE, { email: 'required' }).focusOn, send);
    focusOn(message);
    focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), wrongEmail).focusOn, message);
    assert.equal(email.focus.mock.callCount(), 2);
  });

  it('stays with a visitor who has moved to another control', () => {
    const { form, email, message, send, close } = drawForm();

    for (const elsewhere of [message, close]) {
      focusOn(elsewhere);
      focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), wrongEmail).focusOn, send);
      focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), failed).focusOn, send);
    }
    assert.deepEqual([email.focus.mock.callCount(), send.focus.mock.callCount()], [0, 0]);
  });

  it('stays with a visitor who sent from a field and goes on typing in it', () => {
    const { form, email, message } = drawForm();
    const typing = changeField(startSending(INITIAL_STATE), 'message', 'Hi there and more');

    focusOn(message);
    focusFailure(form, receiveOutcome(typing, wrongEmail).focusOn, message);
    assert.equal(email.focus.mock.callCount(), 0);
  });

  it('stays with a visitor who sent from a field and moves the caret in it', () => {
    const { form, email, message } = drawForm();
    const moving = pressKey(startSending(INITIAL_STATE), 'ArrowLeft');

    focusOn(message);
    focusFailure(form, receiveOutcome(moving, wrongEmail).focusOn, message);
    assert.equal(email.focus.mock.callCount(), 0);
  });

  it('stays in the field it was sent from when no field is wrong', () => {
    const { form, message, send } = drawForm();

    focusOn(message);
    focusFailure(form, receiveOutcome(startSending(INITIAL_STATE), failed).focusOn, message);
    assert.equal(send.focus.mock.callCount(), 0);
  });

  it('does not move when nothing has failed', () => {
    const { form, email, send } = drawForm();

    focusOn(null);
    focusFailure(form, INITIAL_STATE.focusOn, null);
    assert.deepEqual([email.focus.mock.callCount(), send.focus.mock.callCount()], [0, 0]);
  });
});
